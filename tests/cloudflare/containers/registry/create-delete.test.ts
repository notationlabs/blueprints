import { afterAll, expect, test } from "vitest";
import {
  CloudflareAlreadyExistsError,
  CloudflareNotFoundError,
} from "../../../../blueprints/cloudflare/transport.ts";
import { secretsStore } from "../../secrets-store/helpers.ts";
import {
  accessKeyId,
  accountId,
  containers,
  containersSecret,
  ecrDomain,
  expectError,
  failure,
  listed,
  recordRegistry,
  removeRegistries,
  removeSecrets,
} from "./helpers.ts";

afterAll(removeRegistries);
afterAll(removeSecrets);

async function configure(domain: string) {
  const secret = await containersSecret("registry");
  const auth = {
    public_credential: accessKeyId,
    private_credential: {
      store_id: secret.store_id,
      secret_name: secret.secret_name,
    },
  };
  const answer = await containers.createImageRegistry({
    account_id: accountId,
    domain,
    kind: "ECR",
    auth,
  });
  recordRegistry(domain);
  return { answer, auth, secret };
}

test("a POST configures an ECR registry, and the list returns its kind, its public credential and the reference to its secret", async () => {
  const domain = ecrDomain("us-east-1");
  const { answer, auth } = await configure(domain);
  expect(answer).toEqual({ domain, created_at: expect.any(String) });
  expect(await listed(domain)).toEqual([
    {
      domain,
      kind: "ECR",
      public_key: accessKeyId,
      private_credential: auth.private_credential,
      created_at: answer.created_at,
    },
  ]);
  const all = await containers.listImageRegistries({ account_id: accountId });
  expect(all.find((r) => r.domain === "registry.cloudflare.com")?.kind).toBe(
    "default",
  );
});

test("a second POST for the domain is refused with 409 1000 and changes nothing", async () => {
  const domain = ecrDomain("us-east-2");
  const { answer } = await configure(domain);
  const other = await containersSecret("registry-other");
  const error = await failure(
    containers.createImageRegistry({
      account_id: accountId,
      domain,
      kind: "ECR",
      auth: {
        public_credential: "AKIAI44QH8DHBEXAMPLE",
        private_credential: {
          store_id: other.store_id,
          secret_name: other.secret_name,
        },
      },
    }),
  );
  expectError(error, CloudflareAlreadyExistsError, {
    kind: "already exists",
    code: "1000",
    status: 409,
    message: '{"error":"IMAGE_REGISTRY_ALREADY_EXISTS"}',
  });
  const [registry] = await listed(domain);
  expect(registry).toMatchObject({
    public_key: accessKeyId,
    created_at: answer.created_at,
  });
});

test("a DELETE answers the domain and the secret's reference, leaves the secret, and the domain can be configured again at once", async () => {
  const domain = ecrDomain("us-west-1");
  const { secret } = await configure(domain);
  const answer = await containers.deleteImageRegistry({
    account_id: accountId,
    domain,
  });
  expect(answer).toEqual({
    domain,
    secrets_store_ref: `${secret.store_id}:${secret.secret_name}`,
  });
  expect(await listed(domain)).toEqual([]);
  const kept = await secretsStore.getSecret({
    account_id: accountId,
    store_id: secret.store_id,
    secret_id: secret.id,
  });
  expect(kept.name).toBe(secret.secret_name);
  await configure(domain);
  expect(await listed(domain)).toHaveLength(1);
});

test("a DELETE of a domain that isn't configured is refused with 404 1701", async () => {
  const domain = ecrDomain("us-west-2");
  const { answer } = await configure(domain);
  expect(answer.domain).toBe(domain);
  await containers.deleteImageRegistry({ account_id: accountId, domain });
  const error = await failure(
    containers.deleteImageRegistry({ account_id: accountId, domain }),
  );
  expectError(error, CloudflareNotFoundError, {
    kind: "not found",
    code: "1701",
    status: 404,
    message: '{"error":"IMAGE_REGISTRY_NOT_FOUND"}',
  });
});
