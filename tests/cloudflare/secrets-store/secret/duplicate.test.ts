import { test, expect, beforeAll, afterAll } from "vitest";
import {
  CloudflareAlreadyExistsError,
  CloudflareError,
  CloudflareInvalidInputError,
  CloudflareNotFoundError,
} from "../../../../blueprints/cloudflare/transport.ts";
import type { DuplicateSecretInput } from "../../../../blueprints/cloudflare/secrets-store.ts";
import { call } from "../guard.ts";
import {
  accountId,
  expectError,
  failure,
  getSecret,
  makeSecret,
  missingId,
  removeSecretsNamed,
  secretName,
  secretsStore,
  theStore,
  waitForStatus,
  type Secret,
} from "./helpers";

// Every secret of this file, the copies included, has a name that starts with
// `prefix`, so that the tests can see what a duplicate made and remove it.
const prefix = secretName("dup");
let store: string;
// The secret that the tests copy. It is the only secret that a test
// duplicates: never one that the test didn't make.
let source: Secret;

beforeAll(async () => {
  store = await theStore();
  source = await makeSecret(store, `${prefix}_source`, {
    comment: "source comment",
    scopes: ["workers", "dex"],
  });
  source = (await waitForStatus(store, source.id, "active")) as Secret;
});

afterAll(async () => {
  if (store) await removeSecretsNamed(store, prefix);
});

const DUPLICATE =
  "POST /accounts/{account_id}/secrets_store/stores/{store_id}/secrets/{secret_id}/duplicate";

// A duplicate of the source with the client.
function duplicate(
  fields: Omit<DuplicateSecretInput, "account_id" | "store_id" | "secret_id">,
) {
  return secretsStore.duplicateSecret({ ...path(), ...fields });
}

// A duplicate of the source with any body, for bodies that the client doesn't
// send, such as one without `name` or with a `value`.
function duplicateRaw(body: unknown) {
  return call<{ result: Secret }>(DUPLICATE, { path: path(), body });
}

const path = () => ({
  account_id: accountId,
  store_id: store,
  secret_id: source.id,
});

// The store's secrets whose names start with `start`.
async function namedFrom(start: string) {
  const { result } = await secretsStore.listSecrets({
    account_id: accountId,
    store_id: store,
    search: start,
    per_page: 100,
  });
  return result.filter((secret) => secret.name?.startsWith(start));
}

// The source as a read returns it. The source is active before the tests
// start, so only a change by a call would change this.
async function sourceNow() {
  return getSecret(store, source.id);
}

test("a duplicate makes a new secret with a new id, the given name, comment and scopes, in the same store, without returning a value, and leaves the source unchanged", async () => {
  const before = await sourceNow();
  const name = `${prefix}_copy`;
  const copy = await duplicate({
    name,
    comment: "copy comment",
    scopes: ["access"],
  });

  expect(copy).toEqual({
    id: expect.stringMatching(/^[0-9a-f]{32}$/),
    store_id: store,
    name,
    comment: "copy comment",
    scopes: ["access"],
    status: expect.stringMatching(/^(pending|active)$/),
    created: expect.any(String),
    modified: copy.created,
  });
  expect(copy.id).not.toBe(source.id);
  expect(copy).not.toHaveProperty("value");

  const read = await getSecret(store, copy.id);
  expect(read).toMatchObject({
    id: copy.id,
    store_id: store,
    name,
    comment: "copy comment",
    scopes: ["access"],
  });
  expect(read).not.toHaveProperty("value");
  expect(await sourceNow()).toEqual(before);
});

test("a duplicate without a comment gives the new secret comment null, not the source's comment", async () => {
  expect(source.comment).toBe("source comment");
  const copy = await duplicate({
    name: `${prefix}_nocomment`,
    scopes: ["workers"],
  });
  expect(copy.comment).toBeNull();
  expect((await getSecret(store, copy.id)).comment).toBeNull();
});

test("a duplicate answers with the new secret pending or active, and the new secret is active within seconds", async () => {
  const copy = await duplicate({
    name: `${prefix}_status`,
    scopes: ["workers"],
  });
  expect(["pending", "active"]).toContain(copy.status);
  expect((await waitForStatus(store, copy.id, "active", 30_000)).status).toBe(
    "active",
  );
});

test("a duplicate without scopes, or with no scopes, is refused with 400 1001 secret_scopes_empty and makes no secret", async () => {
  const start = `${prefix}_noscopes`;
  expectError(
    await failure(duplicateRaw({ name: `${start}_a` })),
    CloudflareError,
    { code: "1001", status: 400, message: "secret_scopes_empty" },
  );
  expectError(
    await failure(duplicate({ name: `${start}_b`, scopes: [] })),
    CloudflareInvalidInputError,
    { code: "1001", status: 400, message: "secret_scopes_empty" },
  );
  expect(await namedFrom(start)).toEqual([]);
});

test("a duplicate without a name, or with an empty name, is refused with 400 1001 secret_name_empty and makes no secret", async () => {
  const { result: before } = await secretsStore.listSecrets({
    account_id: accountId,
    store_id: store,
    per_page: 100,
  });
  expectError(
    await failure(duplicateRaw({ scopes: ["workers"] })),
    CloudflareError,
    { code: "1001", status: 400, message: "secret_name_empty" },
  );
  expectError(
    await failure(duplicate({ name: "", scopes: ["workers"] })),
    CloudflareInvalidInputError,
    { code: "1001", status: 400, message: "secret_name_empty" },
  );
  const { result: after } = await secretsStore.listSecrets({
    account_id: accountId,
    store_id: store,
    per_page: 100,
  });
  expect(after.map((s) => s.id).sort()).toEqual(before.map((s) => s.id).sort());
});

// The characters that a name may have, besides ASCII letters, digits, `-`
// and `_`, and some that it may not. The accepted ones are the characters
// between `Z` and `a` in ASCII.
const acceptedInName = ["[", "\\", "]", "^", "`"];
const refusedInName = [..." ./:é!@#$%&*()+=,;'\"?<>{}|~"];

test("a duplicate refuses a name of 256 characters with 400 1001 secret_name_too_long, and a name with a character other than an ASCII letter, a digit, '-', '_', '[', '\\', ']', '^' or '`' with invalid_secret_name, and makes no secret", async () => {
  const long = `${prefix}_long_`.padEnd(256, "x");
  expect(long).toHaveLength(256);
  expectError(
    await failure(duplicate({ name: long, scopes: ["workers"] })),
    CloudflareInvalidInputError,
    { code: "1001", status: 400, message: "secret_name_too_long" },
  );
  for (const character of refusedInName) {
    const name = `${prefix}_bad${character}x`;
    const error = await failure(duplicate({ name, scopes: ["workers"] }));
    // The character is in the compared value, so that a failure names it.
    expect({ character, message: error.message }).toEqual({
      character,
      message: "invalid_secret_name",
    });
    expectError(error, CloudflareInvalidInputError, {
      code: "1001",
      status: 400,
      message: "invalid_secret_name",
    });
  }
  expect(await namedFrom(`${prefix}_long_`)).toEqual([]);
  expect(await namedFrom(`${prefix}_bad`)).toEqual([]);
});

test("a duplicate accepts a name with '[', '\\', ']', '^' or '`'", async () => {
  for (const character of acceptedInName) {
    const name = `${prefix}_ok${character}x`;
    const copy = await duplicate({ name, scopes: ["workers"] });
    expect(copy.name).toBe(name);
  }
});

test("a duplicate to a name that the store has is refused with 400 1003 secret_name_already_exists and leaves that secret unchanged", async () => {
  const before = await sourceNow();
  expectError(
    await failure(duplicate({ name: source.name, scopes: ["access"] })),
    CloudflareAlreadyExistsError,
    {
      code: "1003",
      status: 400,
      message: "secret_name_already_exists: {name}",
    },
  );
  expect(await sourceNow()).toEqual(before);
  expect((await namedFrom(source.name)).map((s) => s.id)).toEqual([source.id]);
});

test("a duplicate refuses an unknown scope, a repeated scope, more than 6 scopes and scopes that aren't a list, with the messages of the PATCH, and makes no secret", async () => {
  const start = `${prefix}_badscopes`;
  const cases: [unknown, string][] = [
    [["nope"], "secret_scope_invalid"],
    [["workers", "workers"], "secret_scopes_contains_duplicates"],
    [
      [
        "workers",
        "ai_gateway",
        "dex",
        "access",
        "containers",
        "websearch",
        "x",
      ],
      "secret_scopes_too_many",
    ],
    ["workers", "invalid_json_body"],
  ];
  for (const [i, [scopes, message]] of cases.entries()) {
    const error = await failure(
      duplicateRaw({ name: `${start}_${i}`, scopes }),
    );
    // The case is in the compared value, so that a failure names it.
    expect({
      scopes,
      status: error.status,
      code: error.code,
      message: error.message,
    }).toEqual({
      scopes,
      status: 400,
      code: "1001",
      message,
    });
  }
  expect(await namedFrom(start)).toEqual([]);
});

test("a duplicate with a comment that is a number is refused with 400 1001 invalid_json_body and makes no secret", async () => {
  const name = `${prefix}_numcomment`;
  expectError(
    await failure(duplicateRaw({ name, scopes: ["workers"], comment: 5 })),
    CloudflareError,
    { code: "1001", status: 400, message: "invalid_json_body" },
  );
  expect(await namedFrom(name)).toEqual([]);
});

test("a duplicate with value is refused with 400 1001 unknown_field and makes no secret", async () => {
  const name = `${prefix}_withvalue`;
  expectError(
    await failure(duplicateRaw({ name, scopes: ["workers"], value: "x" })),
    CloudflareError,
    { code: "1001", status: 400, message: "unknown_field" },
  );
  expect(await namedFrom(name)).toEqual([]);
});

test("a duplicate of a secret that the store doesn't have is refused with 404 1001 secret_not_found", async () => {
  const name = `${prefix}_nosource`;
  expectError(
    await failure(
      secretsStore.duplicateSecret({
        ...path(),
        secret_id: missingId,
        name,
        scopes: ["workers"],
      }),
    ),
    CloudflareNotFoundError,
    { code: "1001", status: 404, message: "secret_not_found" },
  );
  expect(await namedFrom(name)).toEqual([]);
});

test("a duplicate in a store that doesn't exist is refused with 404 1001 store_not_found", async () => {
  expect(missingId).not.toBe(store);
  const name = `${prefix}_nostore`;
  expectError(
    await failure(
      secretsStore.duplicateSecret({
        ...path(),
        store_id: missingId,
        name,
        scopes: ["workers"],
      }),
    ),
    CloudflareNotFoundError,
    { code: "1001", status: 404, message: "store_not_found" },
  );
  expect(await namedFrom(name)).toEqual([]);
});
