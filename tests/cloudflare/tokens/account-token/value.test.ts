import { afterAll, expect, test } from "vitest";
import {
  accountId,
  deleteTokens,
  errorsOf,
  kvListStatus,
  makeToken,
  pollUntil,
} from "./helpers.ts";

afterAll(deleteTokens);

test("a new token's value is refused with 401, code 10000, `Authentication error` at once, and accepted within seconds", async () => {
  const token = await makeToken("value");

  const response = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}/storage/kv/namespaces`,
    { headers: { Authorization: `Bearer ${token.value}` } },
  );
  expect(response.status).toBe(401);
  expect(errorsOf(await response.json())).toEqual([
    { code: 10000, message: "Authentication error" },
  ]);

  const accepted = await pollUntil(
    async () => (await kvListStatus(token.value)) === 200,
    60_000,
  );
  console.log(`value accepted ${accepted} ms after the first refusal`);
});
