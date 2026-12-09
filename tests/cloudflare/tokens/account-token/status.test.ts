import { afterAll, expect, test } from "vitest";
import {
  CloudflareError,
  call,
} from "../../../../blueprints/cloudflare/transport.ts";
import { expectError } from "../../../helpers.ts";
import {
  accountId,
  deleteTokens,
  failure,
  kvListStatus,
  makeToken,
  pollUntil,
  tokens,
} from "./helpers.ts";

afterAll(deleteTokens);

const put = (token_id: string, body: unknown) =>
  call("PUT /accounts/{account_id}/tokens/{token_id}", {
    path: { account_id: accountId, token_id },
    body,
  });

const setStatus = (token_id: string, status: "active" | "disabled") =>
  tokens.updateAccountToken({ account_id: accountId, token_id, status });

const read = (token_id: string) =>
  tokens.getAccountToken({ account_id: accountId, token_id });

// The answer of a call that lists the account's KV namespaces with `value` as
// its bearer token.
async function kvList(value: string) {
  const response = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}/storage/kv/namespaces`,
    { headers: { Authorization: `Bearer ${value}` } },
  );
  return { status: response.status, body: await response.json() };
}

test("a disabled token's value is refused with 401, code 10000, Authentication error, within seconds, and accepted again within seconds of re-enabling it", async () => {
  const created = await makeToken("st-cycle");
  await pollUntil(async () => (await kvListStatus(created.value)) === 200);

  const disabled = await setStatus(created.id, "disabled");
  expect(disabled.status).toBe("disabled");
  expect((await read(created.id)).status).toBe("disabled");
  const toRefuse = await pollUntil(
    async () => (await kvListStatus(created.value)) !== 200,
    60_000,
  );
  expect(await kvList(created.value)).toEqual({
    status: 401,
    body: {
      success: false,
      errors: [{ code: 10000, message: "Authentication error" }],
      messages: [],
      result: null,
    },
  });

  const active = await setStatus(created.id, "active");
  expect(active.status).toBe("active");
  expect((await read(created.id)).status).toBe("active");
  const toAccept = await pollUntil(
    async () => (await kvListStatus(created.value)) === 200,
    60_000,
  );

  console.log(
    `refused ${toRefuse} ms after disabling, accepted ${toAccept} ms after re-enabling`,
  );
});

test("a PUT with status expired succeeds and leaves the token active: an active token stays active and a disabled token becomes active", async () => {
  const created = await makeToken("st-expired");

  const fromActive = await put(created.id, { status: "expired" });
  expect((fromActive.result as { status: string }).status).toBe("active");
  expect((await read(created.id)).status).toBe("active");

  await setStatus(created.id, "disabled");
  const fromDisabled = await put(created.id, { status: "expired" });
  expect((fromDisabled.result as { status: string }).status).toBe("active");
  expect((await read(created.id)).status).toBe("active");
});

test("a PUT with an unknown status fails with 400, code 400, and keeps the status", async () => {
  const created = await makeToken("st-bogus");

  const error = await failure(put(created.id, { status: "bogus" }));

  expectError(error, CloudflareError, { code: "400", status: 400 });
  expect(error.message).toBe(
    '- All of the required rules must pass for `{ "status": "bogus" }`\n  - status must be in `{ "active", "disabled", "expired" }`',
  );
  expect((await read(created.id)).status).toBe("active");
});
