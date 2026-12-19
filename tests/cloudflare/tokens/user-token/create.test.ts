import { afterAll, expect, test } from "vitest";
import {
  accountId,
  accountResource,
  create,
  deleteTokens,
  kvListStatus,
  kvReadGroup,
  kvReadPolicy,
  listAll,
  makeToken,
  pollUntil,
  raw,
  read,
  refusal,
  remove,
  time,
  tokenName,
  hour,
} from "./helpers.ts";
import { Tokens } from "../../../../blueprints/cloudflare/tokens.ts";

afterAll(deleteTokens);

const timestamp = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;
const id = /^[0-9a-f]{32}$/;

test("a created token is returned with its value by the POST, and read at once by the GET and the list without the value", async () => {
  const name = tokenName("create");
  const { value, ...stored } = await makeToken("create", {
    name,
    expires_on: undefined,
  });
  try {
    expect(/^cfut_.{48}$/.test(value)).toBe(true);
    expect(stored).toEqual({
      id: expect.stringMatching(id),
      name,
      status: "active",
      issued_on: expect.stringMatching(timestamp),
      modified_on: stored.issued_on,
      last_used_on: null,
      policies: [
        {
          id: expect.stringMatching(id),
          effect: "allow",
          resources: { [accountResource]: "*" },
          permission_groups: [
            { id: kvReadGroup, name: "Workers KV Storage Read" },
          ],
        },
      ],
      token_prefix: "cfut",
      token_suffix: value.slice(-4),
    });
    expect(await read(stored.id)).toEqual(stored);
    expect(await listAll()).toContainEqual(stored);
  } finally {
    await remove(stored.id);
  }
});

test("a new value is accepted within seconds, and until then refused with 401", async () => {
  const { value } = await makeToken("new");
  const refused = new Set<number>();
  const ms = await pollUntil(async () => {
    const status = await kvListStatus(value);
    if (status !== 200) refused.add(status);
    return status === 200;
  });
  expect(ms).toBeLessThan(60_000);
  expect([...refused].filter((status) => status !== 401)).toEqual([]);
});

test("status and unknown members of a create are ignored", async () => {
  const token = await raw(create, {
    name: tokenName("ignored"),
    expires_on: time(hour),
    policies: [kvReadPolicy()],
    status: "disabled",
    bogus: 1,
  });
  expect(token.status).toBe("active");
  expect(token).not.toHaveProperty("bogus");
});

test("the account's calls for tokens don't find a user token, and the user's list doesn't have the account's tokens", async () => {
  const { id: token_id } = await makeToken("owner");
  const account = new Tokens();
  const at = { account_id: accountId };
  expect(
    await refusal(account.getAccountToken({ ...at, token_id })),
  ).toMatchObject({ status: 404, code: "1003" });
  const { result } = await account.listAccountTokens({ ...at, per_page: 1000 });
  expect(result.length).toBeGreaterThan(0);
  expect(result.map((t) => t.id)).not.toContain(token_id);
  const own = (await listAll()).map((t) => t.id);
  expect(result.filter((t) => own.includes(t.id))).toEqual([]);
});
