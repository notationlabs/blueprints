import { afterAll, expect, test } from "vitest";
import {
  deleteTokens,
  listAll,
  makeToken,
  prefix,
  failure,
  tokens,
} from "./helpers.ts";

afterAll(deleteTokens);

const list = (query: Parameters<typeof tokens.listUserTokens>[0] = {}) =>
  tokens.listUserTokens(query);
const ids = (result: { id: string }[]) => result.map((t) => t.id);

test("the list is in the order of the names, ignoring case, whatever direction says, and its pages have each token once", async () => {
  for (const name of ["b", "A", "c", "D"]) {
    await makeToken(name, { name: `${prefix}-${name}` });
  }
  const all = (await list({ per_page: 1000 })).result;
  expect(
    all
      .filter((t) => t.name?.startsWith(prefix))
      .map((t) => t.name!.slice(prefix.length + 1)),
  ).toEqual(["A", "b", "c", "D"]);
  for (const direction of ["asc", "desc"] as const) {
    expect(ids((await list({ per_page: 1000, direction })).result)).toEqual(
      ids(all),
    );
  }
  const paged = [];
  const total_pages = Math.ceil(all.length / 4);
  for (let page = 1; page <= total_pages; page++) {
    const { result, result_info } = await list({ per_page: 4, page });
    expect(result_info).toEqual({
      page,
      per_page: 4,
      count: result.length,
      total_count: all.length,
      total_pages,
    });
    paged.push(...ids(result));
  }
  expect(new Set(paged)).toEqual(new Set(ids(all)));
  expect(paged).toHaveLength(all.length);
});

test("per_page takes 1 to 1000, 0 means the default of 20, page 0 is page 1, and a page past the last is empty", async () => {
  await makeToken("page");
  const size = async (per_page?: number) => {
    const { result, result_info } = await list({ per_page });
    return [result_info.per_page, result.length];
  };
  const total = (await list({ per_page: 1000 })).result.length;
  expect(await size()).toEqual([20, Math.min(20, total)]);
  expect(await size(0)).toEqual([20, Math.min(20, total)]);
  expect(await size(1)).toEqual([1, 1]);
  expect(await size(51)).toEqual([51, Math.min(51, total)]);
  expect(await size(1000)).toEqual([1000, total]);
  expect((await list({ page: 0 })).result_info.page).toBe(1);
  expect((await list({ page: 99 })).result).toEqual([]);
  expect(await listAll()).not.toEqual([]);
});

test("a per_page below 0 or above 1000, and a negative page, are refused with 400, code 6008", async () => {
  for (const query of [{ per_page: -1 }, { per_page: 1001 }, { page: -1 }]) {
    const { code, status, message, body } = await failure(list(query));
    expect({ code, status, message }).toEqual({
      status: 400,
      code: "6008",
      message: "Invalid request parameters",
    });
    const { errors } = body as { errors: { error_chain: unknown }[] };
    expect(errors[0]!.error_chain).toMatchObject([
      "page" in query
        ? {
            code: 11001,
            message: "page variable must be a number greater than 0",
          }
        : {
            code: 11000,
            message: "per_page variable must be a number between 1 and 1000",
          },
    ]);
  }
});
