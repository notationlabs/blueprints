import { afterAll, expect, test } from "vitest";
import { Tokens } from "../../../../blueprints/cloudflare/tokens.ts";
import {
  exchange,
  type Envelope,
} from "../../../../blueprints/cloudflare/transport.ts";
import {
  makeToken as makeAccountToken,
  deleteTokens as deleteAccountTokens,
} from "../account-token/helpers.ts";
import {
  deleteTokens,
  hour,
  kvListStatus,
  makeToken,
  pollUntil,
  read,
  refusal,
  settle,
  time,
  tokens,
} from "./helpers.ts";

afterAll(deleteTokens);
afterAll(deleteAccountTokens);

const verify = (token: string) => new Tokens({ token }).verifyUserToken({});

async function verifyUntil(token: string, status: string) {
  let last: Awaited<ReturnType<typeof verify>> | undefined;
  await pollUntil(async () => {
    const r = await settle(verify(token));
    // A new value is refused until every server knows it.
    if (!r.ok) expect(r.error.code).toBe("1000");
    last = r.ok ? r.body : undefined;
    return last?.status === status;
  });
  return last!;
}

// The client returns the result alone, without the status and the messages.
async function messages(token: string) {
  const { status, bytes } = await exchange(
    "GET /user/tokens/verify",
    {},
    { token },
  );
  expect(status).toBe(200);
  const { messages } = JSON.parse(new TextDecoder().decode(bytes)) as Envelope;
  return messages.map(({ code, message }) => ({ code, message }));
}

/** The message of an expired token, with the time that it expired. */
const expiredAt = (expires_on: string) => ({
  code: 10003,
  message: `This API Token was expired at ${expires_on.replace("T", " ").replace("Z", "+00")}`,
});

const codes = async (token: string) =>
  (await messages(token)).map(({ code }) => code);

test("verify answers the id, status and times of the token that sends it, also for one that is not yet valid, expired or disabled, with a message code for each", async () => {
  const expires_on = time(hour);
  const active = await makeToken("active", { expires_on });
  const { id } = active;
  expect(await verifyUntil(active.value, "active")).toEqual({
    id,
    status: "active",
    expires_on,
  });
  expect(await codes(active.value)).toEqual([10000]);

  const not_before = time(hour / 2);
  const early = await makeToken("early", { expires_on, not_before });
  expect(await verifyUntil(early.value, "active")).toEqual({
    id: early.id,
    status: "active",
    expires_on,
    not_before,
  });
  expect(await codes(early.value)).toEqual([10002]);

  const soon = time(20_000);
  const short = await makeToken("short", { expires_on: soon });
  expect(await verifyUntil(short.value, "expired")).toEqual({
    id: short.id,
    status: "expired",
    expires_on: soon,
  });
  expect(await messages(short.value)).toEqual([
    { code: 10001, message: "This API Token was expired" },
    expiredAt(soon),
  ]);

  await tokens.updateUserToken({ token_id: id, status: "disabled" });
  expect((await verifyUntil(active.value, "disabled")).id).toBe(id);
  expect(await codes(active.value)).toEqual([10001]);
});

test("verify needs no permission on tokens, ignores the token's condition, and sets last_used_on within 5 minutes", async () => {
  const { id, value, last_used_on } = await makeToken("use", {
    condition: { request_ip: { in: ["192.0.2.0/24"] } },
  });
  expect(last_used_on).toBeNull();
  expect((await verifyUntil(value, "active")).id).toBe(id);
  // Before any other call with the value, which could set it too.
  await pollUntil(async () => Boolean((await read(id)).last_used_on), 300_000);
  expect((await read(id)).last_used_on).toMatch(/^\d{4}-\d\d-\d\dT[\d:]{8}Z$/);
  expect(await kvListStatus(value)).toBe(401);
});

test("verify refuses a deleted token, an unknown value and an account's token with 401, code 1000, and a malformed value with 400, code 6003", async () => {
  const { id, value } = await makeToken("refused");
  await verifyUntil(value, "active");
  const refused = { status: 401, code: "1000", message: "Invalid API Token" };
  const unknown =
    value.slice(0, -4) + (value.endsWith("aaaa") ? "bbbb" : "aaaa");
  expect(await refusal(verify(unknown))).toEqual(refused);
  const account = await makeAccountToken("user-verify");
  await pollUntil(async () => (await kvListStatus(account.value)) === 200);
  expect(await refusal(verify(account.value))).toEqual(refused);
  expect(await refusal(verify("malformed"))).toEqual({
    status: 400,
    code: "6003",
    message: "Invalid request headers",
  });
  await tokens.deleteUserToken({ token_id: id });
  await pollUntil(async () => {
    const r = await settle(verify(value));
    return !r.ok && r.error.code === "1000";
  });
});
