import { setTimeout as sleep } from "node:timers/promises";
import { afterAll, expect, test } from "vitest";
import {
  deleteTokens,
  failure,
  kvListStatus,
  kvReadPolicy,
  listAll,
  makeToken,
  pollUntil,
  raw,
  read,
  refusal,
  time,
  tokenName,
  tokens,
  unknownId,
  update,
} from "./helpers.ts";

afterAll(deleteTokens);

const accepted = (value: string) =>
  pollUntil(async () => (await kvListStatus(value)) === 200);
const refused = (value: string) =>
  pollUntil(async () => (await kvListStatus(value)) === 401);

test("a PUT keeps the members that it omits, the id, issued_on and the value, and a GET right after it returns the change", async () => {
  const { value, ...before } = await makeToken("keep", {
    not_before: time(-60_000),
    condition: { request_ip: { not_in: ["192.0.2.0/24"] } },
  });
  await accepted(value);
  const name = tokenName("renamed");
  const updated = await tokens.updateUserToken({ token_id: before.id, name });
  expect(updated).toEqual({
    ...before,
    name,
    modified_on: updated.modified_on,
  });
  expect(await read(before.id)).toEqual(updated);
  const { policies } = await tokens.updateUserToken({
    token_id: before.id,
    policies: [kvReadPolicy()],
  });
  expect((await read(before.id)).policies).toEqual(policies);
  expect((await read(before.id)).token_suffix).toBe(value.slice(-4));
  for (let i = 0; i < 5; i++) {
    expect(await kvListStatus(value)).toBe(200);
    await sleep(1000);
  }
});

test("a PUT with {} or without a body changes only modified_on, and unknown and read-only members are ignored", async () => {
  const { value: _, ...before } = await makeToken("noop");
  let last = before.modified_on;
  for (const body of [
    {},
    undefined,
    {
      bogus: 1,
      id: unknownId,
      issued_on: "2020-01-01T00:00:00Z",
      modified_on: "2020-01-01T00:00:00Z",
      token_suffix: "abcd",
    },
  ]) {
    await sleep(1100);
    const updated = await raw(update, body, before.id);
    expect(updated).toEqual({ ...before, modified_on: expect.any(String) });
    expect(Date.parse(updated.modified_on)).toBeGreaterThan(Date.parse(last));
    last = updated.modified_on;
  }
});

test("the same PUT twice gives the same token, except for modified_on and the ids of policies sent without one", async () => {
  const { id } = await makeToken("twice");
  const body = {
    name: tokenName("twice"),
    policies: [kvReadPolicy()],
    condition: { request_ip: { not_in: ["192.0.2.0/24"] } },
  };
  const put = async () => {
    const { modified_on: _, policies, ...rest } = await raw(update, body, id);
    return {
      rest: { ...rest, policies: policies.map((p: any) => ({ ...p, id: "" })) },
      policy: policies[0].id,
    };
  };
  const [first, second] = [await put(), await put()];
  expect(second.rest).toEqual(first.rest);
  expect(second.policy).not.toBe(first.policy);
});

test("a disabled token is listed, its value is refused with 401 within seconds, and it is accepted again within seconds of a PUT of active", async () => {
  const { id, value } = await makeToken("status");
  await accepted(value);
  await tokens.updateUserToken({ token_id: id, status: "disabled" });
  expect((await read(id)).status).toBe("disabled");
  expect((await listAll()).find((t) => t.id === id)!.status).toBe("disabled");
  await refused(value);
  await tokens.updateUserToken({ token_id: id, status: "active" });
  await accepted(value);
});

test("a PUT of status expired makes the token active, and another status or null is refused with 400, code 400", async () => {
  const { id } = await makeToken("status");
  await tokens.updateUserToken({ token_id: id, status: "disabled" });
  for (const status of ["x", null]) {
    expect(await refusal(raw(update, { status }, id))).toMatchObject({
      status: 400,
      code: "400",
    });
    expect((await read(id)).status).toBe("disabled");
  }
  expect((await raw(update, { status: "expired" }, id)).status).toBe("active");
  expect((await read(id)).status).toBe("active");
});

test("a roll, with {} or without a body, returns a new value that replaces the old one within seconds, and changes only token_suffix and modified_on", async () => {
  const { value, ...before } = await makeToken("roll");
  await accepted(value);
  let old = value;
  let modified = Date.parse(before.modified_on!);
  for (const body of [{}, undefined]) {
    // modified_on has whole seconds.
    await new Promise((resolve) => setTimeout(resolve, 2000));
    const next: string = await raw(
      "PUT /user/tokens/{token_id}/value",
      body,
      before.id,
    );
    expect(/^cfut_.{48}$/.test(next) && next !== old).toBe(true);
    await accepted(next);
    await refused(old);
    const after = await read(before.id);
    expect(after).toEqual({
      ...before,
      token_suffix: next.slice(-4),
      modified_on: expect.any(String),
    });
    expect(Date.parse(after.modified_on!)).toBeGreaterThan(modified);
    modified = Date.parse(after.modified_on!);
    old = next;
  }
});

test("a roll of a disabled token keeps it disabled, and the new value is accepted after a PUT of active", async () => {
  const { id } = await makeToken("rolled");
  await tokens.updateUserToken({ token_id: id, status: "disabled" });
  const value = await raw("PUT /user/tokens/{token_id}/value", {}, id);
  expect((await read(id)).status).toBe("disabled");
  expect(await kvListStatus(value)).toBe(401);
  await tokens.updateUserToken({ token_id: id, status: "active" });
  await accepted(value);
});

test("a DELETE answers the id, the GET then fails with 404 and the value is refused with 401 within seconds", async () => {
  const { id, value } = await makeToken("delete");
  await accepted(value);
  expect(await tokens.deleteUserToken({ token_id: id })).toEqual({ id });
  expect((await refusal(read(id))).status).toBe(404);
  expect((await listAll()).map((t) => t.id)).not.toContain(id);
  await refused(value);
});

test("each call on a token that doesn't exist or was deleted fails with 404, code 1003, and one on an id that isn't 32 characters with 400, code 7003", async () => {
  const { id } = await makeToken("missing");
  await tokens.deleteUserToken({ token_id: id });
  const calls = (token_id: string) => [
    () => read(token_id),
    () => tokens.updateUserToken({ token_id, name: "x" }),
    () => tokens.rollUserToken({ token_id }),
    () => tokens.deleteUserToken({ token_id }),
  ];
  for (const token_id of [id, unknownId]) {
    for (const send of calls(token_id)) {
      expect(await refusal(send())).toEqual({
        status: 404,
        code: "1003",
        message: expect.stringMatching(/^[Tt]oken not found$/),
      });
    }
  }
  for (const send of calls("zzz")) {
    const error = await failure(send());
    expect(error).toMatchObject({
      status: 400,
      code: "7003",
      body: {
        errors: [
          { code: 7003 },
          { code: 7000, message: "No route for that URI" },
        ],
      },
    });
    expect(error.message).toMatch(/^Could not route to \/user\/tokens\/zzz/);
  }
});
