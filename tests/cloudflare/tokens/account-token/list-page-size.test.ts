import { afterAll, beforeAll, expect, test } from "vitest";
import { CloudflareInvalidInputError } from "../../../../blueprints/cloudflare/transport.ts";
import { expectError } from "../../../helpers.ts";
import {
  accountId,
  deleteTokens,
  errorsOf,
  failure,
  makeToken,
  tokens,
} from "./helpers.ts";

afterAll(deleteTokens);

const list = (per_page: number) =>
  tokens.listAccountTokens({ account_id: accountId, per_page });

// More than 50 tokens of this file's own, so that the account has more than
// 50 however many tokens other tests delete.
beforeAll(async () => {
  for (let i = 0; i < 52; i += 4) {
    await Promise.all(
      Array.from({ length: 4 }, (_, j) => makeToken(`ps${i + j}`)),
    );
  }
}, 240_000);

test("per_page above 50 is honoured: 51 answers 51 tokens, and 1000 answers every token on one page", async () => {
  const { result, result_info } = await list(51);
  expect(result).toHaveLength(51);
  expect(result_info).toMatchObject({ page: 1, per_page: 51, count: 51 });

  const all = await list(1000);
  expect(all.result.length).toBeGreaterThan(51);
  expect(all.result_info).toEqual({
    page: 1,
    per_page: 1000,
    count: all.result.length,
    total_count: all.result.length,
    total_pages: 1,
  });
});

test("per_page below 5 is honoured: 4 answers pages of 4 tokens, and 1 pages of 1", async () => {
  for (const per_page of [4, 1]) {
    const { result, result_info } = await list(per_page);
    expect(result).toHaveLength(per_page);
    expect(result_info).toEqual({
      page: 1,
      per_page,
      count: per_page,
      total_count: expect.any(Number),
      total_pages: Math.ceil(result_info.total_count / per_page),
    });
  }
});

test("per_page 0, or a value that isn't a number, answers the default 20 tokens", async () => {
  for (const per_page of [0, "abc" as never]) {
    const { result, result_info } = await list(per_page);
    expect(result).toHaveLength(20);
    expect(result_info).toMatchObject({ page: 1, per_page: 20, count: 20 });
  }
});

test("per_page below 1 or above 1000, such as -1 and 1001, is refused with 400, code 6008, 'Invalid request parameters', for per_page between 1 and 1000", async () => {
  for (const per_page of [-1, 1001]) {
    const error = await failure(list(per_page));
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
            code: 11000,
            message: "per_page variable must be a number between 1 and 1000",
          },
        ],
      },
    ]);
  }
});
