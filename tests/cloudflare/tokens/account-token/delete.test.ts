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

const notFound = [{ code: 1003, message: "token not found" }];

test("a delete answers the token's id, after which GET and a second DELETE are refused with 404, code 1003, `token not found`, and the value is refused within seconds", async () => {
  const token = await makeToken("del");
  await pollUntil(async () => (await kvListStatus(token.value)) === 200);
  const path = { account_id: accountId, token_id: token.id };

  const answer = await call("DELETE /accounts/{account_id}/tokens/{token_id}", {
    path,
  });
  expect(answer).toEqual(ok({ id: token.id }));

  const refused = pollUntil(
    async () => (await kvListStatus(token.value)) === 401,
    60_000,
  );

  const read = await failure(tokens.getAccountToken(path));
  expect(read.status).toBe(404);
  expect(errorsOf(read.body)).toEqual(notFound);

  const again = await failure(tokens.deleteAccountToken(path));
  expect(again.status).toBe(404);
  expect(errorsOf(again.body)).toEqual(notFound);

  console.log(`value refused ${await refused} ms after the delete`);
});
