import { setTimeout as sleep } from "node:timers/promises";
import { afterAll, expect, test } from "vitest";
import {
  account_id,
  address,
  cleanUp,
  domain,
  email,
  failure,
} from "../helpers.ts";

afterAll(cleanUp);

const get = (suppression_id: string) =>
  email.getSuppression({ account_id, suppression_id });

test("a create without a scope covers the account, and the GET returns it with its defaults", async () => {
  const to = address("create");
  const made = await email.createSuppression({ account_id, email: to });
  expect(made).toEqual({
    id: expect.stringMatching(/^[0-9a-f-]{36}$/),
    scope: { type: "account" },
  });
  expect(await get(made.id)).toEqual({
    ...made,
    email: to,
    note: null,
    expires_at: null,
    reason: "manual",
    read_only: false,
    created_at: expect.any(String),
  });
});

test("an address can be suppressed for the account and for a sending domain, whose name is stored in lower case without its last dot", async () => {
  const to = address("domain");
  const value = domain("domain");
  const all = await email.createSuppression({ account_id, email: to });
  const one = await email.createSuppression({
    account_id,
    email: to.toUpperCase(),
    scope: { type: "sending_domain", value: `${value.toUpperCase()}.` },
  });
  expect(one.id).not.toBe(all.id);
  expect(one.scope).toEqual({ type: "sending_domain", value });
  expect((await get(one.id)).email).toBe(to);
});

test("a create of an address that is suppressed in the same scope keeps the id and the expiry, and replaces the note that it sends", async () => {
  const at = { account_id, email: address("again") };
  const expires_at = "2030-01-01T00:00:00.000Z";
  const { id } = await email.createSuppression({
    ...at,
    note: "a",
    expires_at,
  });
  const before = await get(id);
  expect(before).toMatchObject({ note: "a", expires_at });
  expect((await email.createSuppression(at)).id).toBe(id);
  expect(await get(id)).toEqual(before);
  const changed = { note: "b", expires_at: "2031-01-01T00:00:00.000Z" };
  expect((await email.createSuppression({ ...at, ...changed })).id).toBe(id);
  expect(await get(id)).toEqual({ ...before, note: "b" });
});

test("a PATCH changes what it sends and keeps the rest, and clears the note with an empty string and the expiry with null", async () => {
  const expires_at = "2030-01-01T00:00:00.000Z";
  const { id } = await email.createSuppression({
    account_id,
    email: address("patch"),
  });
  const before = await get(id);
  const patch = (body: { note?: string; expires_at?: string | null }) =>
    email.updateSuppression({
      account_id,
      suppression_id: id,
      ...body,
    } as never);
  expect(await patch({ expires_at })).toEqual({ ...before, expires_at });
  expect(await patch({ note: "x" })).toEqual({
    ...before,
    expires_at,
    note: "x",
  });
  expect(await patch({ note: "" })).toEqual({ ...before, expires_at });
  expect(await patch({ expires_at: null })).toEqual(before);
  expect(await get(id)).toEqual(before);
});

test("a DELETE removes the suppression, a second DELETE and a GET are refused, and a new create gives another id", async () => {
  const at = { account_id, email: address("delete") };
  const made = await email.createSuppression(at);
  const key = { account_id, suppression_id: made.id };
  expect(await email.deleteSuppression(key)).toEqual(made);
  for (const send of [
    () => email.deleteSuppression(key),
    () => get(made.id),
  ])
    expect(await failure(send())).toMatchObject({
      status: 404,
      code: undefined,
      matched: { kind: "not found" },
    });
  expect((await email.createSuppression(at)).id).not.toBe(made.id);
});

test("a suppression that has expired is gone, and the address can be suppressed again", async () => {
  const to = address("expired");
  const { id } = await email.createSuppression({
    account_id,
    email: to,
    expires_at: new Date(Date.now() + 10_000).toISOString(),
  });
  const at = { account_id, suppression_id: id };
  expect((await email.getSuppression(at)).email).toBe(to);
  await sleep(13_000);
  for (const send of [
    () => email.getSuppression(at),
    () => email.updateSuppression({ ...at, note: "x" }),
  ])
    expect(await failure(send())).toMatchObject({ status: 404 });
  const { result } = await email.listSuppressions({ account_id, email: to });
  expect(result).toEqual([]);
  const again = await email.createSuppression({ account_id, email: to });
  expect(again.id).not.toBe(id);
});
