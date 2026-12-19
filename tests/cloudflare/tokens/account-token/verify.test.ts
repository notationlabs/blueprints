import { afterAll, expect, test } from "vitest";
import { Tokens } from "../../../../blueprints/cloudflare/tokens.ts";
import {
  CloudflarePermissionError,
  exchange,
  type Envelope,
} from "../../../../blueprints/cloudflare/transport.ts";
import { expectError } from "../../../helpers.ts";
import {
  accountId,
  deleteTokens,
  failure,
  kvListStatus,
  makeToken,
  pollUntil,
  settle,
  tokens,
} from "./helpers.ts";

afterAll(deleteTokens);

const verify = (token: string, account_id = accountId) =>
  new Tokens({ token }).verifyAccountToken({ account_id });

/** Verifies `token` every 2 s until the answer has `status`. */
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
    "GET /accounts/{account_id}/tokens/verify",
    { path: { account_id: accountId } },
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

const time = (ms: number) =>
  new Date(Date.now() + ms).toISOString().replace(/\.\d+Z$/, "Z");

const invalidToken = {
  code: "1000",
  status: 401,
  message: "Invalid API Token",
};

test("verify answers the token that sends it: its id, status, expires_on and not_before, for active, not yet valid, disabled and expired tokens, whose messages say why the token can't be used", async () => {
  const expires_on = time(3600_000);
  const active = await makeToken("ve-active", { expires_on });
  const { id } = active;
  const answer = await verifyUntil(active.value, "active");
  expect(answer).toEqual({ id, status: "active", expires_on });
  expect(await messages(active.value)).toMatchObject([
    { code: 10000, message: "This API Token is valid and active" },
  ]);

  const not_before = time(1800_000);
  const later = await makeToken("ve-later", { expires_on, not_before });
  const early = await verifyUntil(later.value, "active");
  expect(early).toEqual({
    id: later.id,
    status: "active",
    expires_on,
    not_before,
  });
  expect(await messages(later.value)).toMatchObject([{ code: 10002 }]);

  const soon = time(20_000);
  const short = await makeToken("ve-expired", { expires_on: soon });
  const expired = await verifyUntil(short.value, "expired");
  expect(expired).toEqual({
    id: short.id,
    status: "expired",
    expires_on: soon,
  });
  expect(await messages(short.value)).toEqual([
    { code: 10001, message: "This API Token was expired" },
    expiredAt(soon),
  ]);

  await tokens.updateAccountToken({
    account_id: accountId,
    token_id: id,
    status: "disabled",
  });
  const disabled = await verifyUntil(active.value, "disabled");
  expect(disabled).toEqual({ id, status: "disabled", expires_on });
  expect(await messages(active.value)).toMatchObject([
    { code: 10001, message: "This API Token was disabled" },
  ]);
});

test("verify works without any permission on tokens, and also from an address that the token's condition refuses", async () => {
  const { id, value } = await makeToken("ve-ip", {
    condition: { request_ip: { in: ["192.0.2.1/32"] } },
  });
  expect(await verifyUntil(value, "active")).toEqual({
    id,
    status: "active",
  });
  expect(await kvListStatus(value)).not.toBe(200);
});

test("verify refuses a deleted token, an unknown value and another account's path with 401, code 1000, and a malformed value with 400, code 6003", async () => {
  const { id, value } = await makeToken("ve-refused");
  await verifyUntil(value, "active");
  const other = "0".repeat(32);
  for (const promise of [
    () => verify(value, other),
    () =>
      verify(value.slice(0, -4) + (value.endsWith("aaaa") ? "bbbb" : "aaaa")),
  ]) {
    expectError(
      await failure(promise()),
      CloudflarePermissionError,
      invalidToken,
    );
  }
  const malformed = await failure(verify("malformed"));
  expect(malformed).toMatchObject({ code: "6003", status: 400 });
  await tokens.deleteAccountToken({ account_id: accountId, token_id: id });
  await pollUntil(async () => {
    const r = await settle(verify(value));
    return !r.ok && r.error.code === "1000" && r.error.status === 401;
  });
});
