import { test, expect, beforeAll, afterAll } from "vitest";
import {
  CloudflareError,
  CloudflareInvalidInputError,
} from "../../../../blueprints/cloudflare/transport.ts";
import {
  accountId,
  createSecrets,
  expectError,
  failure,
  getSecret,
  makeSecret,
  patchRaw,
  removeSecret,
  removeSecretsNamed,
  secretName,
  secretsStore,
  theStore,
  waitForStatus,
  type Secret,
} from "./helpers";

let store: string;
let secret: Secret;

// The prefix of the names of secrets that a refused create would have made.
const refusedPrefix = "bp_scopes_refused";

beforeAll(async () => {
  store = await theStore();
  secret = await makeSecret(store, secretName("scopes"));
});

afterAll(async () => {
  if (secret) await removeSecret(store, secret.id);
  // A create that a test expects to be refused but isn't makes a secret.
  if (store) await removeSecretsNamed(store, refusedPrefix);
});

const on = () => ({
  account_id: accountId,
  store_id: store,
  secret_id: secret.id,
});

const invalid = (message: string) => ({
  code: "1001",
  status: 400,
  message,
});

const valid = [
  "workers",
  "ai_gateway",
  "dex",
  "access",
  "containers",
  "websearch",
] as const;

// Asserts that a PATCH and a create with `scopes` are both refused with
// 400 1001 `message`.
async function expectRefused(scopes: unknown, message: string) {
  expectError(
    await failure(patchRaw(store, secret.id, { scopes })),
    CloudflareError,
    invalid(message),
  );
  expectError(
    await failure(
      createSecrets(store, [
        { name: secretName(refusedPrefix.slice(3)), value: "v", scopes },
      ]),
    ),
    CloudflareInvalidInputError,
    { kind: "invalid input", ...invalid(message) },
  );
}

test("scopes: [] is refused with 400 1001 secret_scopes_empty", async () => {
  await expectRefused([], "secret_scopes_empty");
});

test("an unknown scope is refused with 400 1001 secret_scope_invalid", async () => {
  await expectRefused(["bogus"], "secret_scope_invalid");
  await expectRefused(["workers", "bogus"], "secret_scope_invalid");
});

// The API model lists `agents`, so its refusal may be because the test
// account doesn't have the feature.
test("agents is refused on the test account with 400 1001 secret_scope_invalid", async () => {
  await expectRefused(["agents"], "secret_scope_invalid");
});

test("duplicate scopes are refused with 400 1001 secret_scopes_contains_duplicates", async () => {
  await expectRefused(
    ["workers", "workers"],
    "secret_scopes_contains_duplicates",
  );
});

test("scopes that are not an array are refused with 400 1001 invalid_json_body", async () => {
  await expectRefused("workers", "invalid_json_body");
});

test("a refused PATCH of scopes leaves the scopes unchanged", async () => {
  await secretsStore.updateSecret({ ...on(), scopes: ["workers"] });
  await waitForStatus(store, secret.id, "active");
  await failure(patchRaw(store, secret.id, { scopes: ["bogus"] }));
  await failure(patchRaw(store, secret.id, { scopes: [] }));
  expect((await getSecret(store, secret.id)).scopes).toEqual(["workers"]);
});

test("each of workers, ai_gateway, dex, access, containers and websearch is accepted alone", async () => {
  for (const scope of valid) {
    const updated = await secretsStore.updateSecret({
      ...on(),
      scopes: [scope],
    });
    expect(updated.scopes).toEqual([scope]);
  }
});

test("six distinct valid scopes are accepted", async () => {
  const six = await secretsStore.updateSecret({ ...on(), scopes: [...valid] });
  expect([...six.scopes!].sort()).toEqual([...valid].sort());
});

test("seven scopes are refused with 400 1001 secret_scopes_too_many", async () => {
  await expectRefused([...valid, "bogus"], "secret_scopes_too_many");
});

test("the PATCH answer lists scopes in the order of the request, and a GET lists them sorted", async () => {
  const scopes = ["websearch", "workers", "access"];
  const updated = await secretsStore.updateSecret({
    ...on(),
    scopes: scopes as never,
  });
  expect(updated.scopes).toEqual(scopes);
  const read = await getSecret(store, secret.id);
  expect(read.scopes).toEqual(["access", "websearch", "workers"]);

  const others = ["workers", "dex", "ai_gateway"];
  const again = await secretsStore.updateSecret({
    ...on(),
    scopes: others as never,
  });
  expect(again.scopes).toEqual(others);
  expect((await getSecret(store, secret.id)).scopes).toEqual([
    "ai_gateway",
    "dex",
    "workers",
  ]);
});
