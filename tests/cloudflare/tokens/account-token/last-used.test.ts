import { afterAll, expect, test } from "vitest";
import {
  accountId,
  deleteTokens,
  kvListStatus,
  makeToken,
  pollUntil,
  tokens,
} from "./helpers.ts";

afterAll(deleteTokens);

const timestamp = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;

const read = (id: string) =>
  tokens.getAccountToken({ account_id: accountId, token_id: id });

test("last_used_on is null after create, and is set to the time of a call to tokens/verify within 4 minutes, while a token used only to list KV namespaces, as long before, still has null", async () => {
  const [verified, listed] = await Promise.all([
    makeToken("lu-verify"),
    makeToken("lu-kv"),
  ]);
  expect(verified.last_used_on).toBeNull();
  await Promise.all(
    [verified, listed].map((token) =>
      pollUntil(async () => (await kvListStatus(token.value)) === 200),
    ),
  );

  const usedAt = new Date();
  const response = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}/tokens/verify`,
    { headers: { Authorization: `Bearer ${verified.value}` } },
  );
  expect(response.status).toBe(200);

  const ms = await pollUntil(
    async () => (await read(verified.id)).last_used_on !== null,
    240_000,
  );
  console.log(`last_used_on set ${ms} ms after the verify`);

  const after = await read(verified.id);
  expect(after.last_used_on).toMatch(timestamp);
  const lastUsed = Date.parse(after.last_used_on!);
  expect(Math.abs(lastUsed - usedAt.getTime())).toBeLessThan(5000);

  // The KV list token was used before the verify, so it has had as long.
  expect((await read(listed.id)).last_used_on).toBeNull();
}, 300_000);
