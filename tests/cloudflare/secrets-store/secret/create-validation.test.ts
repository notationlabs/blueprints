import { setTimeout as sleep } from "node:timers/promises";
import { test, expect, beforeAll, afterAll } from "vitest";
import {
  CloudflareAlreadyExistsError,
  CloudflareInvalidInputError,
} from "../../../../blueprints/cloudflare/transport.ts";
import {
  accountId,
  createSecrets,
  expectError,
  failure,
  makeSecret,
  removeSecretsNamed,
  secretName,
  secretsStore,
  theStore,
} from "./helpers";

// Every secret of this file has a name that starts with `prefix`, so that the
// tests can see what a create made and remove it.
const prefix = secretName("valid");
let store: string;

beforeAll(async () => {
  store = await theStore();
});

afterAll(async () => {
  await removeSecretsNamed(store, prefix);
});

const workers = { value: "v", scopes: ["workers"] };

// The names of the store's secrets that start with `start`.
async function namesFrom(start: string): Promise<string[]> {
  const { result } = await secretsStore.listSecrets({
    account_id: accountId,
    store_id: store,
    search: start,
    per_page: 100,
  });
  return result
    .map((secret) => secret.name!)
    .filter((name) => name.startsWith(start));
}

// Asserts that a create of `body` is refused with 400, `code` and exactly
// `message`: 1001 as invalid input, and 1003 as a name that the store has.
async function expectRefused(body: unknown, code: string, message: string) {
  const error = await failure(createSecrets(store, body));
  const [kind, type] =
    code === "1003"
      ? (["already exists", CloudflareAlreadyExistsError] as const)
      : (["invalid input", CloudflareInvalidInputError] as const);
  expectError(error, type, { kind, code, status: 400, message });
  expect(error.message).toBe(message);
}

// Asserts that a create of one secret named `name` succeeds.
async function expectAccepted(name: string) {
  const made = await createSecrets(store, [{ name, ...workers }]);
  expect(made).toEqual([expect.objectContaining({ name })]);
}

test("a create without scopes, or with no scopes, is refused with 1001 secret_scopes_empty", async () => {
  const name = `${prefix}_noscopes`;
  await expectRefused([{ name, value: "v" }], "1001", "secret_scopes_empty");
  await expectRefused(
    [{ name, value: "v", scopes: [] }],
    "1001",
    "secret_scopes_empty",
  );
  expect(await namesFrom(name)).toEqual([]);
});

test("a body that is an object, not a list, is refused with 1001 invalid_json_body", async () => {
  const name = `${prefix}_object`;
  await expectRefused({ name, ...workers }, "1001", "invalid_json_body");
  expect(await namesFrom(name)).toEqual([]);
});

test("a create of an empty list succeeds with result null", async () => {
  expect(await createSecrets(store, [])).toBeNull();
});

test("a create without a name, or with an empty name, is refused with 1001 secret_name_empty", async () => {
  await expectRefused([{ ...workers }], "1001", "secret_name_empty");
  await expectRefused([{ name: "", ...workers }], "1001", "secret_name_empty");
});

test("a create without a value, or with an empty value, is refused with 1001 secret_value_empty", async () => {
  const name = `${prefix}_novalue`;
  await expectRefused(
    [{ name, scopes: ["workers"] }],
    "1001",
    "secret_value_empty",
  );
  await expectRefused(
    [{ name, value: "", scopes: ["workers"] }],
    "1001",
    "secret_value_empty",
  );
  expect(await namesFrom(name)).toEqual([]);
});

test("a name of 255 characters is accepted and one of 256 is refused with 1001 secret_name_too_long", async () => {
  const long = `${prefix}_long_`;
  const name256 = long.padEnd(256, "y");
  await expectRefused(
    [{ name: name256, ...workers }],
    "1001",
    "secret_name_too_long",
  );
  await expectAccepted(long.padEnd(255, "x"));
  expect(await namesFrom(long)).toEqual([long.padEnd(255, "x")]);
});

test("a name may have upper case letters and '-'", async () => {
  await expectAccepted(`${prefix}_dash-name`);
  await expectAccepted(`${prefix}_UPPER`);
});

// The name doesn't start with `prefix`, so the test removes it itself.
test("a name that starts with a digit is accepted", async () => {
  const name = `1${prefix}_digit`;
  try {
    await expectAccepted(name);
  } finally {
    await removeSecretsNamed(store, name);
  }
});

test("a name with a space, '.', '/', ':' or a non-ASCII letter is refused with 1001 invalid_secret_name", async () => {
  const start = `${prefix}_bad`;
  for (const name of [
    `${start} space`,
    `${start}.dot`,
    `${start}/slash`,
    `${start}:colon`,
    `${start}é`,
  ]) {
    await expectRefused([{ name, ...workers }], "1001", "invalid_secret_name");
  }
  expect(await namesFrom(start)).toEqual([]);
});

test("a value of 65536 bytes is accepted and one of 65537 bytes is refused with 1001 secret_value_too_long", async () => {
  const name = `${prefix}_bigvalue`;
  await expectRefused(
    [{ name, value: "a".repeat(65537), scopes: ["workers"] }],
    "1001",
    "secret_value_too_long",
  );
  const made = await makeSecret(store, name, { value: "a".repeat(65536) });
  expect(made.name).toBe(name);
});

test("the value limit counts UTF-8 bytes, not characters", async () => {
  const name = `${prefix}_utf8value`;
  // "é" is two bytes in UTF-8: 32769 of them are 65538 bytes.
  await expectRefused(
    [{ name, value: "é".repeat(32769), scopes: ["workers"] }],
    "1001",
    "secret_value_too_long",
  );
  const made = await makeSecret(store, name, { value: "é".repeat(32768) });
  expect(made.name).toBe(name);
});

test("a create of a name that the store has is refused with 1003 secret_name_already_exists and leaves the secret unchanged", async () => {
  const name = `${prefix}_taken`;
  const original = await makeSecret(store, name, { comment: "original" });
  const on = { account_id: accountId, store_id: store, secret_id: original.id };
  // Activation changes `modified`, so compare after it.
  let before = await secretsStore.getSecret(on);
  for (let i = 0; before.status !== "active" && i < 60; i++) {
    await sleep(500);
    before = await secretsStore.getSecret(on);
  }

  // The same values as the secret's, then other values.
  await expectRefused(
    [{ name, value: "test-value", scopes: ["workers"], comment: "original" }],
    "1003",
    `secret_name_already_exists: ${name}`,
  );
  await expectRefused(
    [{ name, value: "other", scopes: ["ai_gateway"], comment: "replacement" }],
    "1003",
    `secret_name_already_exists: ${name}`,
  );

  expect(await secretsStore.getSecret(on)).toEqual(before);
  expect(before).toMatchObject({ comment: "original", scopes: ["workers"] });
  expect(await namesFrom(name)).toEqual([name]);
});

test("a create of two secrets of the same name is refused with 1003 and makes neither", async () => {
  const name = `${prefix}_twice`;
  await expectRefused(
    [
      { name, ...workers },
      { name, ...workers },
    ],
    "1003",
    `secret_name_already_exists: ${name}`,
  );
  expect(await namesFrom(name)).toEqual([]);
});

test("a create of two secrets where either is invalid is refused and makes neither", async () => {
  const start = `${prefix}_pair`;
  await expectRefused(
    [
      { name: `${start} first`, ...workers },
      { name: `${start}_second`, ...workers },
    ],
    "1001",
    "invalid_secret_name",
  );
  await expectRefused(
    [
      { name: `${start}_first`, ...workers },
      { name: `${start} second`, ...workers },
    ],
    "1001",
    "invalid_secret_name",
  );
  await expectRefused(
    [
      { name: `${start}_first`, ...workers },
      { name: `${start}_second`, scopes: ["workers"] },
    ],
    "1001",
    "secret_value_empty",
  );
  expect(await namesFrom(start)).toEqual([]);
});

test("a create of two secrets where the second's name is taken is refused and makes neither", async () => {
  const start = `${prefix}_pairtaken`;
  await makeSecret(store, `${start}_taken`);
  await expectRefused(
    [
      { name: `${start}_new`, ...workers },
      { name: `${start}_taken`, ...workers },
    ],
    "1003",
    `secret_name_already_exists: ${start}_taken`,
  );
  expect(await namesFrom(start)).toEqual([`${start}_taken`]);
});

test("a create of two valid secrets makes both", async () => {
  const start = `${prefix}_both`;
  const made = await createSecrets(store, [
    { name: `${start}_one`, ...workers },
    { name: `${start}_two`, ...workers },
  ]);
  expect(made!.map((secret) => secret.name)).toEqual([
    `${start}_one`,
    `${start}_two`,
  ]);
  expect((await namesFrom(start)).sort()).toEqual([
    `${start}_one`,
    `${start}_two`,
  ]);
});

test("a create with a value or a comment that is not a string is refused with 1001 invalid_json_body", async () => {
  const name = `${prefix}_types`;
  await expectRefused(
    [{ name, value: 5, scopes: ["workers"] }],
    "1001",
    "invalid_json_body",
  );
  await expectRefused(
    [{ name, ...workers, comment: 5 }],
    "1001",
    "invalid_json_body",
  );
  expect(await namesFrom(name)).toEqual([]);
});
