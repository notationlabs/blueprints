import { afterAll, beforeAll, expect, test } from "vitest";
import { CloudflareInvalidInputError } from "../../../../blueprints/cloudflare/transport.ts";
import { expectError } from "../../../helpers.ts";
import {
  accountId,
  deleteTokens,
  errorsOf,
  failure,
  kvReadPolicy,
  makeToken,
  pollUntil,
  tokens,
} from "./helpers.ts";

afterAll(deleteTokens);

type ListInput = Omit<
  Parameters<typeof tokens.listAccountTokens>[0],
  "account_id" | "page"
>;

// Every token of the account, read page by page.
async function allTokens(query: ListInput = {}) {
  const all = [];
  for (let page = 1; ; page++) {
    const { result, result_info } = await tokens.listAccountTokens({
      account_id: accountId,
      page,
      per_page: 50,
      ...query,
    });
    all.push(...result);
    if (page >= result_info.total_pages) break;
  }
  return all;
}

const at = (ms: number) =>
  new Date(Date.now() + ms).toISOString().replace(/\.\d+Z$/, "Z");

// Three tokens whose names differ in their order by case. Their labels start
// with a digit, so they sort before the `bp-at-` tokens that other tests
// create and delete while this file runs, and those don't move them between
// pages.
let byName: { id: string }[];

beforeAll(async () => {
  // Created out of the order of their names.
  const c = await makeToken("0c");
  const a = await makeToken("0a");
  const b = await makeToken("0B");
  byName = [a, b, c];
});

const ids = (list: { id: string }[]) => list.map((t) => t.id);

test("a list without page or per_page answers page 1 of 20 tokens, with result_info giving page, per_page, count, total_count and total_pages", async () => {
  const { result, result_info } = await tokens.listAccountTokens({
    account_id: accountId,
  });
  expect(result_info).toEqual({
    page: 1,
    per_page: 20,
    count: result.length,
    total_count: expect.any(Number),
    total_pages: Math.ceil(result_info.total_count / 20),
  });
  expect(result.length).toBe(Math.min(20, result_info.total_count));
});

test("the list is in the order of the tokens' names, ignoring case, and direction asc and desc don't change it", async () => {
  const mine = new Set(ids(byName));
  for (const direction of [undefined, "asc", "desc"] as const) {
    const listed = (await allTokens({ direction })).filter((t) =>
      mine.has(t.id),
    );
    expect(ids(listed)).toEqual(ids(byName));
  }
});

test("paging by 5 tokens visits each token once, in the order of a single page", async () => {
  const paged = [];
  for (let page = 1; ; page++) {
    const { result, result_info } = await tokens.listAccountTokens({
      account_id: accountId,
      page,
      per_page: 5,
    });
    expect(result_info).toMatchObject({ page, per_page: 5 });
    expect(result_info.count).toBe(result.length);
    paged.push(...result);
    if (page >= result_info.total_pages) break;
  }
  const mine = new Set(ids(byName));
  expect(ids(paged.filter((t) => mine.has(t.id)))).toEqual(ids(byName));
});

test("page 0 answers page 1, and a page past the last answers no tokens", async () => {
  const first = await tokens.listAccountTokens({
    account_id: accountId,
    per_page: 5,
  });
  const zero = await tokens.listAccountTokens({
    account_id: accountId,
    page: 0,
    per_page: 5,
  });
  expect(zero.result_info).toMatchObject({ page: 1, per_page: 5, count: 5 });
  // The first page holds tokens that sort before the ones other tests make.
  expect(ids(zero.result)).toEqual(ids(first.result));

  const past = await tokens.listAccountTokens({
    account_id: accountId,
    page: 1000,
  });
  expect(past.result).toEqual([]);
  expect(past.result_info).toEqual({
    page: 1000,
    per_page: 20,
    count: 0,
    total_count: expect.any(Number),
    total_pages: Math.ceil(past.result_info.total_count / 20),
  });
});

test("a negative page is refused with 400, code 6008, 'Invalid request parameters'", async () => {
  const error = await failure(
    tokens.listAccountTokens({ account_id: accountId, page: -1 }),
  );
  expectError(error, CloudflareInvalidInputError, {
    code: "6008",
    status: 400,
    message: "Invalid request parameters",
  });
  expect(errorsOf(error.body)).toEqual([
    {
      code: 6008,
      message: "Invalid request parameters",
      error_chain: [
        {
          code: 11001,
          message: "page variable must be a number greater than 0",
        },
      ],
    },
  ]);
});

test("a disabled token is listed, with status disabled", async () => {
  const token = await makeToken("0dis");
  await tokens.updateAccountToken({
    account_id: accountId,
    token_id: token.id,
    // makeToken sends a name that isn't only whitespace, so it isn't null.
    name: token.name!,
    policies: [kvReadPolicy()],
    status: "disabled",
  });
  const listed = (await allTokens()).find((t) => t.id === token.id);
  expect(listed).toMatchObject({ id: token.id, status: "disabled" });
});

test("the list gives each token the members that GET item gives, condition, expires_on and not_before included", async () => {
  const token = await makeToken("0full", {
    condition: {
      request_ip: { in: ["192.0.2.0/24"], not_in: ["192.0.2.1/32"] },
    },
    expires_on: at(3600_000),
    not_before: at(-60_000),
  });
  const read = await tokens.getAccountToken({
    account_id: accountId,
    token_id: token.id,
  });
  expect(read).toMatchObject({
    condition: token.condition,
    expires_on: token.expires_on,
    not_before: token.not_before,
  });
  const listed = (await allTokens()).find((t) => t.id === token.id);
  expect(listed).toEqual(read);
});

test("a token whose expires_on has passed is left out of the list, and listed with status expired when include_expired is true", async () => {
  const token = await makeToken("0exp", { expires_on: at(60_000) });
  const listedBy = async (query: ListInput) =>
    (await allTokens(query)).find((t) => t.id === token.id);

  expect(await listedBy({})).toMatchObject({ status: "active" });
  expect(await listedBy({ include_expired: true })).toMatchObject({
    status: "active",
  });

  await pollUntil(async () => (await listedBy({})) === undefined, 150_000);
  // It was left out once its expires_on had passed.
  expect(Date.parse(token.expires_on!)).toBeLessThanOrEqual(Date.now());
  expect(await listedBy({ include_expired: false })).toBeUndefined();
  expect(await listedBy({ include_expired: true })).toMatchObject({
    id: token.id,
    status: "expired",
  });
}, 240_000);
