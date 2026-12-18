import { afterAll, expect, test } from "vitest";
import {
  access,
  account_id,
  cleanUp,
  everyone,
  makeApplication,
  makePolicy,
  refusal,
} from "../helpers.ts";

afterAll(cleanUp);

const list = (query: { page?: number; per_page?: number }) =>
  access.listPolicies({ account_id, ...query });

test("the list has the reusable policies, newest first, and not the applications' own policies", async () => {
  const made: string[] = [];
  for (let i = 0; i < 3; i++) made.push((await makePolicy("list")).id);
  const app = await makeApplication("list", { policies: [{ id: made[0]! }] });
  const own = await access.createApplicationPolicy({
    account_id,
    app_id: app.id,
    name: "own",
    decision: "allow",
    include: everyone,
  });
  const { result } = await list({ per_page: 1000 });
  const ids = result.map((p) => p.id);
  expect(ids.filter((id) => made.includes(id))).toEqual(made.reverse());
  expect(ids).not.toContain(own.id);
});

test("per_page takes 0 for the default and up to 1000, and a page past the last is empty", async () => {
  const made: string[] = [];
  for (let i = 0; i < 3; i++) made.push((await makePolicy("page")).id);
  const all = (await list({ per_page: 1000 })).result;
  const total_count = all.length;
  for (const page of [1, 2, total_count + 1]) {
    const { result, result_info } = await list({ per_page: 1, page });
    expect(result.map((p) => p.id)).toEqual(
      all.slice(page - 1, page).map((p) => p.id),
    );
    expect(result_info).toEqual({
      page,
      per_page: 1,
      count: result.length,
      total_count,
      total_pages: total_count,
    });
  }
  const standard = (await list({})).result_info.per_page;
  expect((await list({ per_page: 0 })).result_info.per_page).toBe(standard);
  for (const query of [{ per_page: 1001 }, { per_page: -1 }]) {
    expect(await refusal(list(query))).toMatchObject({
      status: 400,
      code: 12130,
    });
  }
});
