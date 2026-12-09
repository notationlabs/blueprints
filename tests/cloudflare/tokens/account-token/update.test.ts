import { setTimeout as sleep } from "node:timers/promises";
import { afterAll, expect, test } from "vitest";
import {
  CloudflareError,
  call,
} from "../../../../blueprints/cloudflare/transport.ts";
import { expectError } from "../../../helpers.ts";
import {
  accountId,
  accountResource,
  deleteTokens,
  failure,
  kvListStatus,
  kvReadGroup,
  kvReadPolicy,
  makeToken,
  ok,
  pollUntil,
  tokens,
} from "./helpers.ts";

afterAll(deleteTokens);

// The permission group `Workers KV Storage Write`.
const kvWriteGroup = "f7f0eda5697f475c90846e879bab8666";

// Sends the PUT with `body` as it is, or with no body when it is undefined.
const put = (token_id: string, body?: unknown) =>
  call("PUT /accounts/{account_id}/tokens/{token_id}", {
    path: { account_id: accountId, token_id },
    body,
  });

const read = (token_id: string) =>
  tokens.getAccountToken({ account_id: accountId, token_id });

// A token with every optional member set.
const makeFullToken = (label: string) =>
  makeToken(label, {
    condition: {
      request_ip: { in: ["192.0.2.0/24"], not_in: ["192.0.2.1/32"] },
    },
    expires_on: "2030-01-01T00:00:00Z",
    not_before: "2020-01-01T00:00:00Z",
  });

// modified_on has a resolution of a second, so a test waits longer than that
// before a PUT whose modified_on it compares.
const tick = () => sleep(1100);

test("a PUT with only a name renames the token and keeps its policies, condition, expires_on, not_before and status", async () => {
  const { value: _value, ...created } = await makeFullToken("up-name");
  const name = `${created.name}-renamed`;

  const updated = await tokens.updateAccountToken({
    account_id: accountId,
    token_id: created.id,
    name,
  });

  expect(updated).toEqual({
    ...created,
    name,
    modified_on: expect.any(String),
  });
  expect(await read(created.id)).toEqual(updated);
});

test("a PUT with an empty body, or with no body, succeeds and changes nothing but modified_on", async () => {
  const { value: _value, ...created } = await makeFullToken("up-empty");

  await tick();
  const empty = await put(created.id, {});
  expect(empty).toEqual(ok({ ...created, modified_on: expect.any(String) }));
  const afterEmpty = (empty.result as { modified_on: string }).modified_on;
  expect(afterEmpty > created.modified_on).toBe(true);

  await tick();
  const none = await put(created.id);
  expect(none).toEqual(ok({ ...created, modified_on: expect.any(String) }));
  const afterNone = (none.result as { modified_on: string }).modified_on;
  expect(afterNone > afterEmpty).toBe(true);

  expect(await read(created.id)).toEqual(none.result);
});

test("every PUT that succeeds sets modified_on, also one that sends the values the token already has", async () => {
  const created = await makeFullToken("up-mod");
  const steps = [
    { name: `${created.name}-r` },
    { name: `${created.name}-r` },
    { status: "disabled" },
    { status: "disabled" },
    { status: "active" },
    { policies: [kvReadPolicy()] },
    { condition: { request_ip: { in: ["192.0.2.0/24"] } } },
    { expires_on: "2030-01-01T00:00:00Z" },
    { expires_on: "2030-01-01T00:00:00Z" },
    { not_before: "2020-01-01T00:00:00Z" },
  ];
  let last = created.modified_on;
  for (const body of steps) {
    await tick();
    const { result } = await put(created.id, body);
    const { modified_on } = result as { modified_on: string };
    expect(modified_on > last, JSON.stringify(body)).toBe(true);
    last = modified_on;
  }
});

test("a PUT ignores unknown members and the read-only members id, issued_on, modified_on and token_suffix", async () => {
  const { value: _value, ...created } = await makeFullToken("up-ignore");

  const { result } = await put(created.id, {
    unknown_member: 1,
    id: "ffffffffffffffffffffffffffffffff",
    issued_on: "2020-01-01T00:00:00Z",
    modified_on: "2020-01-01T00:00:00Z",
    token_suffix: "zzzz",
    token_prefix: "zzzz",
  });

  expect(result).toEqual({ ...created, modified_on: expect.any(String) });
  expect(
    (result as { modified_on: string }).modified_on >= created.modified_on,
  ).toBe(true);
  expect(await read(created.id)).toEqual(result);
});

test("the same full PUT twice gives the same token, but for modified_on and new policy ids", async () => {
  const created = await makeToken("up-idem");
  const body = {
    name: `${created.name}-i`,
    policies: [kvReadPolicy()],
    condition: { request_ip: { in: ["192.0.2.0/24"] } },
    expires_on: "2030-01-01T00:00:00Z",
    not_before: "2020-01-01T00:00:00Z",
    status: "active",
  };

  const first = (await put(created.id, body)).result as {
    modified_on: string;
    policies: { id: string }[];
  };
  await tick();
  const second = (await put(created.id, body)).result as typeof first;

  const policy = (id: string) => ({
    ...kvReadPolicy(),
    id,
    permission_groups: [{ id: kvReadGroup, name: "Workers KV Storage Read" }],
  });
  expect(second).toEqual({
    ...first,
    modified_on: second.modified_on,
    policies: [policy(second.policies[0]!.id)],
  });
  expect(first.policies).toEqual([policy(first.policies[0]!.id)]);
  expect(second.policies[0]!.id).not.toBe(first.policies[0]!.id);
  expect(second.modified_on > first.modified_on).toBe(true);
});

test("a GET right after a PUT returns what the PUT set", async () => {
  const created = await makeToken("up-lag");
  for (let i = 0; i < 5; i++) {
    const name = `${created.name}-${i}`;
    await tokens.updateAccountToken({
      account_id: accountId,
      token_id: created.id,
      name,
    });
    expect((await read(created.id)).name).toBe(name);
  }
});

test("a PUT that changes the policies keeps the token's value and token_suffix", async () => {
  const created = await makeToken("up-value");
  // A new token's value is accepted only after a few seconds.
  await pollUntil(async () => (await kvListStatus(created.value)) === 200);

  const updated = await tokens.updateAccountToken({
    account_id: accountId,
    token_id: created.id,
    policies: [
      {
        effect: "allow",
        permission_groups: [{ id: kvReadGroup }, { id: kvWriteGroup }],
        resources: { [accountResource]: "*" },
      },
    ],
  });

  expect(updated.token_suffix).toBe(created.token_suffix);
  expect(updated.policies[0]!.permission_groups).toEqual(
    expect.arrayContaining([
      { id: kvWriteGroup, name: "Workers KV Storage Write" },
    ]),
  );
  expect(await kvListStatus(created.value)).toBe(200);
  await sleep(5000);
  expect(await kvListStatus(created.value)).toBe(200);
});

test("a PUT on a token id that doesn't exist, or on a deleted token, fails with 404, code 1003, Token not found", async () => {
  const notFound = {
    kind: "not found",
    code: "1003",
    status: 404,
    message: "Token not found",
  };

  const missing = await failure(
    put("ffffffffffffffffffffffffffffffff", { name: "bp-at-missing" }),
  );
  expectError(missing, CloudflareError, notFound);
  expect(missing.body).toEqual({
    success: false,
    errors: [{ code: 1003, message: "Token not found" }],
    messages: [],
    result: null,
  });

  const deleted = await makeToken("up-deleted");
  await tokens.deleteAccountToken({
    account_id: accountId,
    token_id: deleted.id,
  });
  expectError(
    await failure(put(deleted.id, { name: "bp-at-deleted" })),
    CloudflareError,
    notFound,
  );
  expectError(await failure(put(deleted.id, {})), CloudflareError, notFound);
});

test("a PUT with an expires_on in the past, or not in the format 2005-12-30T01:02:03Z, fails with 400 and keeps expires_on", async () => {
  const created = await makeFullToken("up-exp");

  const past = await failure(
    put(created.id, { expires_on: "2020-01-01T00:00:00Z" }),
  );
  expectError(past, CloudflareError, {
    kind: "invalid input",
    code: "1001",
    status: 400,
    message: 'Please set "expires_on" to a time in the future',
  });

  const malformed = await failure(put(created.id, { expires_on: "tomorrow" }));
  expectError(malformed, CloudflareError, { code: "400", status: 400 });
  expect(malformed.message).toBe(
    '- These rules must pass for `{ "expires_on": "tomorrow" }`\n  - expires_on must be a valid date/time in the format "2005-12-30T01:02:03Z"',
  );

  expect((await read(created.id)).expires_on).toBe(created.expires_on);
});
