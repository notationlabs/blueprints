import { afterAll, expect, test } from "vitest";
import { CloudflareInvalidInputError } from "../../../../blueprints/cloudflare/transport.ts";
import {
  accessKeyId,
  accountId,
  containers,
  containersSecret,
  ecrDomain,
  expectError,
  listed,
  recordRegistry,
  removeRegistries,
  removeSecrets,
  settle,
} from "./helpers.ts";

afterAll(removeRegistries);
afterAll(removeSecrets);

// Sends a POST that the test expects to be refused, with the transport, so
// that the body goes as it is, and returns the error. A POST that succeeds is
// recorded, so that `removeRegistries` deletes it, and fails the test.
async function refused(body: Record<string, unknown>) {
  const attempt = await settle(
    containers.createImageRegistry({ account_id: accountId, ...body } as never),
  );
  if (!attempt.ok) return attempt.error;
  recordRegistry(body.domain as string);
  throw new Error(`the POST configured ${String(body.domain)}`);
}

test.each<[string, string, Record<string, unknown>, string]>([
  [
    "a kind that doesn't match the domain",
    ecrDomain("eu-west-1"),
    { kind: "GAR" },
    '"kind":"expected ECR, but received GAR"',
  ],
  // The list gives `default` for registry.cloudflare.com, which the tests
  // may not configure. The POST refuses `default` as a kind on any domain.
  [
    "the kind default on an ECR domain",
    ecrDomain("ap-south-1"),
    { kind: "default" },
    '"kind":"invalid option: expected one of \\"ECR\\"|\\"DockerHub\\"|\\"GAR\\""',
  ],
  [
    "the kind default on a domain that isn't a supported registry",
    "registry.cloudflare.invalid",
    { kind: "default" },
    '"kind":"invalid option: expected one of \\"ECR\\"|\\"DockerHub\\"|\\"GAR\\""',
  ],
  [
    "a domain that isn't a supported registry",
    "bp.invalid",
    { kind: "DockerHub" },
    '"domain":"bp.invalid is not a supported external registry"',
  ],
  [
    "is_public true",
    ecrDomain("eu-west-2"),
    { is_public: true },
    '"is_public":"external registries must provide credentials"',
  ],
  [
    "no auth",
    ecrDomain("eu-west-3"),
    { auth: undefined },
    '"auth":"expected to receive an auth object for ECR"',
  ],
])(
  "a POST with %s is refused with 400 1602 and configures nothing",
  async (_, domain, change, detail) => {
    const secret = await containersSecret("registry-invalid");
    const body: Record<string, unknown> = {
      domain,
      kind: "ECR",
      auth: {
        public_credential: accessKeyId,
        private_credential: {
          store_id: secret.store_id,
          secret_name: secret.secret_name,
        },
      },
      ...change,
    };
    for (const key of Object.keys(body)) {
      if (body[key] === undefined) delete body[key];
    }
    // `is_public` is sent by the client, so every case goes through it.
    const error = await refused(body);
    expectError(error, CloudflareInvalidInputError, {
      kind: "invalid input",
      code: "1602",
      status: 400,
      message: '{"error":"VALIDATE_INPUT","details":{details}}',
    });
    expect(error.message).toContain(detail);
    expect(await listed(domain)).toEqual([]);
  },
);

test("a POST whose secret doesn't exist is accepted", async () => {
  const domain = ecrDomain("eu-central-1");
  const store = (await containersSecret("registry-store")).store_id;
  const answer = await containers.createImageRegistry({
    account_id: accountId,
    domain,
    kind: "ECR",
    auth: {
      public_credential: accessKeyId,
      private_credential: { store_id: store, secret_name: "bp_none_00000000" },
    },
  });
  recordRegistry(domain);
  expect(answer.domain).toBe(domain);
  expect((await listed(domain))[0]?.private_credential).toEqual({
    store_id: store,
    secret_name: "bp_none_00000000",
  });
});
