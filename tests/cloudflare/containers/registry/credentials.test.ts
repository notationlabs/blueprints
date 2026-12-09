import { afterAll, expect, test } from "vitest";
import {
  CloudflareInvalidInputError,
  CloudflareNotFoundError,
  CloudflarePermissionError,
  CloudflarePreconditionError,
} from "../../../../blueprints/cloudflare/transport.ts";
import {
  accessKeyId,
  accountId,
  containers,
  containersSecret,
  ecrDomain,
  expectError,
  failure,
  recordRegistry,
  removeRegistries,
  removeSecrets,
} from "./helpers.ts";

afterAll(removeRegistries);
afterAll(removeSecrets);

// The account's own registry. The guard lets the tests make credentials,
// which change nothing that exists. No test prints or keeps a password.
const REGISTRY = "registry.cloudflare.com";

const generate = (body: Record<string, unknown>, domain = REGISTRY) =>
  containers.generateImageRegistryCredentials({
    account_id: accountId,
    domain,
    ...body,
  } as never);

// The claims of a password, a JWT, and the algorithm of its header.
function claimsOf(password: string) {
  const [header, payload] = password
    .split(".")
    .slice(0, 2)
    .map((part) => JSON.parse(Buffer.from(part, "base64url").toString()));
  return { alg: header.alg as string, ...payload } as {
    alg: string;
    iat: number;
    exp: number;
    capabilities: string[];
  };
}

const VALIDATE = '{"error":"VALIDATE_INPUT","details":{details}}';

test("a POST for registry.cloudflare.com answers the account, the host, the username v1 and an ES256 password that is new on each call, and configures nothing", async () => {
  const before = await containers.listImageRegistries({
    account_id: accountId,
  });
  const body = { expiration_minutes: 5, permissions: ["pull"] };
  const first = await generate(body);
  const second = await generate(body);
  expect(Object.keys(first).sort()).toEqual(
    ["account_id", "password", "registry_host", "username"].sort(),
  );
  expect(first.account_id).toBe(accountId);
  expect(first.registry_host).toBe(REGISTRY);
  expect(first.username).toBe("v1");
  expect(claimsOf(first.password).alg).toBe("ES256");
  // Compared as a boolean, so that a failure doesn't print a password.
  expect(first.password === second.password).toBe(false);
  const after = await containers.listImageRegistries({
    account_id: accountId,
  });
  expect(after).toEqual(before);
});

test("expiration_minutes sets the password's lifetime exactly, for 1 minute and for a value with no upper limit", async () => {
  for (const minutes of [1, 15, 10_000_000]) {
    const { password } = await generate({
      expiration_minutes: minutes,
      permissions: ["pull"],
    });
    const { iat, exp } = claimsOf(password);
    expect(exp - iat).toBe(minutes * 60);
  }
});

test.each<[string, number, string]>([
  ["0", 0, '"expiration_minutes":"must be greater than or equal to 1"'],
  ["-1", -1, '"expiration_minutes":"must be greater than or equal to 1"'],
  [
    "1.5",
    1.5,
    '"expiration_minutes":"invalid input: expected int, received number"',
  ],
])(
  "an expiration_minutes of %s is refused with 400 1602",
  async (_, minutes, detail) => {
    const error = await failure(
      generate({ expiration_minutes: minutes, permissions: ["pull"] }),
    );
    expectError(error, CloudflareInvalidInputError, {
      kind: "invalid input",
      code: "1602",
      status: 400,
      message: VALIDATE,
    });
    expect((error as Error).message).toContain(detail);
  },
);

test("the password carries the permissions, which can be pull, push, list, any of them, or none", async () => {
  for (const permissions of [
    ["pull"],
    ["push"],
    ["list"],
    ["pull", "push", "list"],
    [],
  ]) {
    const { password } = await generate({
      expiration_minutes: 1,
      permissions,
    });
    expect(claimsOf(password).capabilities).toEqual(permissions);
  }
});

test("an unknown permission is refused with 400 1602, and library_push with 403 1000 on the test account", async () => {
  const unknown = await failure(
    generate({ expiration_minutes: 1, permissions: ["delete"] }),
  );
  expectError(unknown, CloudflareInvalidInputError, {
    kind: "invalid input",
    code: "1602",
    status: 400,
    message: VALIDATE,
  });
  // The validation lists library_push, which the API model leaves out.
  expect((unknown as Error).message).toContain(
    'expected one of \\"pull\\"|\\"push\\"|\\"list\\"|\\"library_push\\"',
  );
  const library = await failure(
    generate({ expiration_minutes: 1, permissions: ["library_push"] }),
  );
  expectError(library, CloudflarePermissionError, {
    kind: "permission",
    code: "1000",
    status: 403,
    message: '{"error":"TOKEN_PERMISSIONS_NOT_ALLOWED"}',
  });
});

test.each(["expiration_minutes", "permissions"])(
  "a POST without %s is refused with 400 1602, which requires it for the managed registry",
  async (name) => {
    const body: Record<string, unknown> = {
      expiration_minutes: 1,
      permissions: ["pull"],
    };
    delete body[name];
    const error = await failure(generate(body));
    expectError(error, CloudflareInvalidInputError, {
      kind: "invalid input",
      code: "1602",
      status: 400,
      message: VALIDATE,
    });
    expect((error as Error).message).toContain(
      `"${name}":"required for managed registries"`,
    );
  },
);

test("a POST for a domain that isn't configured is refused with 404 1701", async () => {
  const domain = ecrDomain("eu-north-1");
  const error = await failure(
    generate({ expiration_minutes: 1, permissions: ["pull"] }, domain),
  );
  expectError(error, CloudflareNotFoundError, {
    kind: "not found",
    code: "1701",
    status: 404,
    message:
      "Image registry not found: Image registry {domain} has not been configured for this account.",
  });
  expect((error as Error).message).toContain(domain);
});

test("a POST for a configured ECR registry whose access key AWS doesn't have is refused with 500 1000", async () => {
  const domain = ecrDomain("eu-central-1");
  const secret = await containersSecret("registry-credentials");
  await containers.createImageRegistry({
    account_id: accountId,
    domain,
    kind: "ECR",
    auth: {
      public_credential: accessKeyId,
      private_credential: {
        store_id: secret.store_id,
        secret_name: secret.secret_name,
      },
    },
  });
  recordRegistry(domain);
  const error = await failure(
    generate({ expiration_minutes: 1, permissions: ["pull"] }, domain),
  );
  expectError(error, CloudflarePreconditionError, {
    kind: "refused",
    code: "1000",
    status: 500,
    message: '{"error":"image registry configuration is in a bad state"}',
  });
  const listed = await containers.listImageRegistries({
    account_id: accountId,
  });
  expect(listed.filter((r) => r.domain === domain)).toHaveLength(1);
});
