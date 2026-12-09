import { afterAll, expect, test } from "vitest";
import { call } from "../../../../blueprints/cloudflare/transport.ts";
import {
  accountId,
  deleteTokens,
  errorsOf,
  failure,
  kvListStatus,
  makeToken,
  ok,
  pollUntil,
  tokens,
} from "./helpers.ts";

afterAll(deleteTokens);

const roll = "PUT /accounts/{account_id}/tokens/{token_id}/value";

test("a roll with an empty body answers the new value as `result`, which is accepted within seconds while the old value is refused, and changes only the token's suffix and modified_on", async () => {
  const token = await makeToken("roll");
  await pollUntil(async () => (await kvListStatus(token.value)) === 200);
  const { value: _value, ...before } = token;

  const answer = await call(roll, {
    path: { account_id: accountId, token_id: token.id },
    body: {},
  });
  expect(answer).toEqual(ok(expect.stringMatching(/^cfat_/)));
  const value = (answer as { result: string }).result;
  expect(value).toHaveLength(token.value.length);
  expect(value).not.toBe(token.value);

  // Both are timed from the roll.
  const [accepted, refused] = await Promise.all([
    pollUntil(async () => (await kvListStatus(value)) === 200, 60_000),
    pollUntil(async () => (await kvListStatus(token.value)) === 401, 60_000),
  ]);
  console.log(`after the roll: new value accepted in ${accepted} ms`);
  console.log(`after the roll: old value refused in ${refused} ms`);

  const after = await tokens.getAccountToken({
    account_id: accountId,
    token_id: token.id,
  });
  // The wait for the first value to be accepted puts the roll at least a
  // second after the create, so the change shows in modified_on's seconds.
  expect(after).toEqual({
    ...before,
    token_suffix: value.slice(-4),
    modified_on: expect.any(String),
  });
  expect(after.modified_on > before.modified_on).toBe(true);
});

test("a roll with no body returns the new value", async () => {
  const token = await makeToken("roll-nobody");
  const value = await tokens.rollAccountToken({
    account_id: accountId,
    token_id: token.id,
  });
  expect(value).toEqual(expect.stringMatching(/^cfat_/));
  expect(value).not.toBe(token.value);
  const read = await tokens.getAccountToken({
    account_id: accountId,
    token_id: token.id,
  });
  expect(read.token_suffix).toBe(value.slice(-4));
});

test("a roll of a token that does not exist is refused with 404, code 1003, `token not found`", async () => {
  const error = await failure(
    tokens.rollAccountToken({
      account_id: accountId,
      token_id: "0".repeat(32),
    }),
  );
  expect(error.status).toBe(404);
  expect(errorsOf(error.body)).toEqual([
    { code: 1003, message: "token not found" },
  ]);
});
