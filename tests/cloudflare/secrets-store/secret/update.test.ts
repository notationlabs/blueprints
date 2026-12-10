import { test, expect, beforeAll, afterAll } from "vitest";
import { CloudflareError } from "../../../../blueprints/cloudflare/transport.ts";
import {
  accountId,
  expectError,
  failure,
  getSecret,
  makeSecret,
  patchRaw,
  removeSecret,
  secretName,
  secretsStore,
  theStore,
  waitForStatus,
  type Secret,
} from "./helpers";

let store: string;
let secret: Secret;

beforeAll(async () => {
  store = await theStore();
  secret = await makeSecret(store, secretName("update"), {
    comment: "first",
    scopes: ["workers"],
  });
});

afterAll(async () => {
  if (secret) await removeSecret(store, secret.id);
});

const on = () => ({
  account_id: accountId,
  store_id: store,
  secret_id: secret.id,
});

// The fields of a secret that a PATCH may change, without `status` and
// `modified`, which every PATCH changes.
const fields = ({ id, store_id, name, comment, scopes, created }: Secret) => ({
  id,
  store_id,
  name,
  comment,
  scopes,
  created,
});

const invalid = (message: string) => ({
  code: "1001",
  status: 400,
  message,
});

test("a PATCH of comment sets it and returns the whole secret", async () => {
  const updated = await secretsStore.updateSecret({
    ...on(),
    comment: "second",
  });
  expect(updated).toEqual({
    id: secret.id,
    store_id: store,
    name: secret.name,
    comment: "second",
    scopes: ["workers"],
    status: "pending",
    created: secret.created,
    modified: expect.any(String),
  });
  expect(updated.modified > secret.modified).toBe(true);
});

test("a PATCH of only comment keeps scopes", async () => {
  await secretsStore.updateSecret({ ...on(), scopes: ["workers", "access"] });
  const updated = await secretsStore.updateSecret({
    ...on(),
    comment: "c-only",
  });
  expect(updated.comment).toBe("c-only");
  expect([...updated.scopes!].sort()).toEqual(["access", "workers"]);
});

test("a PATCH of only scopes keeps comment", async () => {
  await secretsStore.updateSecret({ ...on(), comment: "kept" });
  const updated = await secretsStore.updateSecret({ ...on(), scopes: ["dex"] });
  expect(updated).toMatchObject({ comment: "kept", scopes: ["dex"] });
});

test("a PATCH of only value is accepted and keeps comment and scopes", async () => {
  await secretsStore.updateSecret({
    ...on(),
    comment: "kept",
    scopes: ["workers"],
  });
  const updated = await secretsStore.updateSecret({
    ...on(),
    value: "new-value",
  });
  expect(updated).toMatchObject({
    comment: "kept",
    scopes: ["workers"],
    status: "pending",
  });
  // The value itself can't be read back through the API.
  expect(updated).not.toHaveProperty("value");
});

test("a PATCH of {} is accepted and changes nothing but modified and status", async () => {
  // Becoming active changes `modified` too, so the secret is active first.
  const before = await waitForStatus(store, secret.id, "active");
  const updated = await secretsStore.updateSecret(on());
  expect(fields(updated as Secret)).toEqual(fields(before as Secret));
  expect(updated.modified > before.modified).toBe(true);
});

test("every PATCH, {} included, sets status to pending, and the secret later becomes active, which changes modified again", async () => {
  await waitForStatus(store, secret.id, "active");
  const updated = await secretsStore.updateSecret(on());
  expect(updated.status).toBe("pending");
  const active = await waitForStatus(store, secret.id, "active");
  // Becoming active changes `modified` too.
  expect(active.modified > updated.modified).toBe(true);

  const commented = await secretsStore.updateSecret({
    ...on(),
    comment: "again",
  });
  expect(commented.status).toBe("pending");
  await waitForStatus(store, secret.id, "active");
}, 180_000);

test("a GET straight after a PATCH shows the change", async () => {
  const comment = `read-${Date.now()}`;
  await secretsStore.updateSecret({ ...on(), comment, scopes: ["ai_gateway"] });
  const read = await getSecret(store, secret.id);
  expect(read).toMatchObject({ comment, scopes: ["ai_gateway"] });
});

test("a PATCH with name is refused with 400 1001 unknown_field and changes nothing", async () => {
  // A secret that is pending changes `modified` when it becomes active.
  const before = await waitForStatus(store, secret.id, "active");
  expectError(
    await failure(patchRaw(store, secret.id, { name: secretName("renamed") })),
    CloudflareError,
    invalid("unknown_field"),
  );
  // The refusal holds even when the rest of the body is valid.
  expectError(
    await failure(
      patchRaw(store, secret.id, { name: secretName("renamed"), comment: "x" }),
    ),
    CloudflareError,
    invalid("unknown_field"),
  );
  const after = await getSecret(store, secret.id);
  expect(after).toEqual(before);
});

test("a PATCH with any other unknown key is refused with 400 1001 unknown_field", async () => {
  // A secret that is pending changes `modified` when it becomes active.
  const before = await waitForStatus(store, secret.id, "active");
  expectError(
    await failure(patchRaw(store, secret.id, { foo: 1 })),
    CloudflareError,
    invalid("unknown_field"),
  );
  const after = await getSecret(store, secret.id);
  expect(after).toEqual(before);
});

test('comment: "" sets the comment to ""', async () => {
  await secretsStore.updateSecret({ ...on(), comment: "something" });
  const updated = await secretsStore.updateSecret({ ...on(), comment: "" });
  expect(updated.comment).toBe("");
  expect((await getSecret(store, secret.id)).comment).toBe("");
});

test("comment: null keeps the old comment", async () => {
  await secretsStore.updateSecret({ ...on(), comment: "old" });
  const { result } = await patchRaw(store, secret.id, { comment: null });
  expect(result.comment).toBe("old");
  expect((await getSecret(store, secret.id)).comment).toBe("old");

  // From "", null keeps "" too: no PATCH sets the comment back to null.
  await secretsStore.updateSecret({ ...on(), comment: "" });
  const fromEmpty = await patchRaw(store, secret.id, { comment: null });
  expect(fromEmpty.result.comment).toBe("");
});

test("scopes: null keeps the scopes, rather than inheriting the store's", async () => {
  await secretsStore.updateSecret({ ...on(), scopes: ["workers", "dex"] });
  const { result } = await patchRaw(store, secret.id, { scopes: null });
  expect([...result.scopes!].sort()).toEqual(["dex", "workers"]);
  expect([...(await getSecret(store, secret.id)).scopes!].sort()).toEqual([
    "dex",
    "workers",
  ]);
});

test("a comment that is a number is refused with 400 1001 invalid_json_body", async () => {
  // A secret that is pending changes `modified` when it becomes active.
  const before = await waitForStatus(store, secret.id, "active");
  expectError(
    await failure(patchRaw(store, secret.id, { comment: 5 })),
    CloudflareError,
    invalid("invalid_json_body"),
  );
  expect(await getSecret(store, secret.id)).toEqual(before);
});
