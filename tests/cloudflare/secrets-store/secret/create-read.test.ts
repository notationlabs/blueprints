import { randomBytes } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import { test, expect, beforeAll, afterAll } from "vitest";
import {
  accountId,
  createSecrets,
  makeSecret,
  removeSecretsNamed,
  secretName,
  secretsStore,
  theStore,
} from "./helpers";

// Every secret of this file has a name that starts with `prefix`.
const prefix = secretName("create");
let store: string;

beforeAll(async () => {
  store = await theStore();
});

afterAll(async () => {
  await removeSecretsNamed(store, prefix);
});

const on = (id: string) => ({
  account_id: accountId,
  store_id: store,
  secret_id: id,
});

test("a create answers with the secret pending, comment null, the given scopes and store, a 32-hex id, created equal to modified, and no value", async () => {
  const name = `${prefix}_answer`;
  const value = `value-${randomBytes(8).toString("hex")}`;
  const made = await createSecrets(store, [
    { name, value, scopes: ["workers", "ai_gateway"] },
  ]);

  expect(made).toHaveLength(1);
  const [secret] = made!;
  expect(secret).toEqual({
    id: expect.stringMatching(/^[0-9a-f]{32}$/),
    store_id: store,
    name,
    comment: null,
    scopes: ["workers", "ai_gateway"],
    status: "pending",
    created: expect.any(String),
    modified: expect.any(String),
  });
  expect(secret!.modified).toBe(secret!.created);
  expect(JSON.stringify(made)).not.toContain(value);
});

test("getSecret and listSecrets return a new secret at once, without its value", async () => {
  const name = `${prefix}_read`;
  const value = `value-${randomBytes(8).toString("hex")}`;
  const created = await makeSecret(store, name, { value });

  const got = await secretsStore.getSecret(on(created.id));
  expect(got).toMatchObject({
    id: created.id,
    store_id: store,
    name,
    comment: null,
    scopes: ["workers"],
    created: created.created,
  });
  expect(["pending", "active"]).toContain(got.status);
  expect(JSON.stringify(got)).not.toContain(value);

  const listed = await secretsStore.listSecrets({
    account_id: accountId,
    store_id: store,
    search: name,
  });
  expect(listed.result).toEqual([
    expect.objectContaining({ id: created.id, name, created: created.created }),
  ]);
  expect(JSON.stringify(listed)).not.toContain(value);
});

test("a new secret becomes active within seconds, and activation updates modified", async () => {
  const created = await makeSecret(store, `${prefix}_active`);
  expect(created.status).toBe("pending");
  const start = Date.now();

  let got = await secretsStore.getSecret(on(created.id));
  const statuses = [got.status];
  while (got.status !== "active" && Date.now() - start < 120_000) {
    await sleep(500);
    got = await secretsStore.getSecret(on(created.id));
    statuses.push(got.status);
  }
  const elapsed = Date.now() - start;
  console.log(
    `active after ${elapsed}ms of polling; statuses seen: ${statuses.join(", ")}; created ${got.created}, modified ${got.modified}`,
  );

  expect(got.status).toBe("active");
  expect(new Set(statuses)).toEqual(
    new Set(statuses.length > 1 ? ["pending", "active"] : ["active"]),
  );
  expect(Date.parse(got.modified)).toBeGreaterThan(Date.parse(got.created));
}, 150_000);

test("a create with a comment sets the comment", async () => {
  const name = `${prefix}_comment`;
  const created = await makeSecret(store, name, { comment: "a comment" });
  expect(created.comment).toBe("a comment");

  const got = await secretsStore.getSecret(on(created.id));
  expect(got.comment).toBe("a comment");
});
