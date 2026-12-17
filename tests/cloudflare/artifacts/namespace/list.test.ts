import { expect, test } from "vitest";
import { account, artifacts, invalid, reserveNamespace } from "../helpers.ts";

test("list pages follow the cursor without repeating a namespace, and the last page has totals instead of a cursor", async () => {
  const made = [reserveNamespace(), reserveNamespace()];
  for (const at of made) await artifacts.createNamespace(at);
  const complete = await artifacts.listNamespaces({ ...account, limit: 200 });
  expect(complete.result_info).toEqual({
    page: 1,
    per_page: 200,
    total_pages: 1,
    count: complete.result.length,
    total_count: complete.result.length,
  });

  const seen: string[] = [];
  let cursor: string | undefined;
  do {
    const page = await artifacts.listNamespaces({
      ...account,
      limit: 1,
      cursor,
    });
    expect(page.result.length).toBeLessThanOrEqual(1);
    expect(page.result_info).toEqual(
      page.result_info.cursor
        ? { per_page: 1, count: 1, cursor: expect.any(String) }
        : {
            page: 1,
            per_page: 1,
            total_pages: complete.result.length,
            count: page.result.length,
            total_count: complete.result.length,
          },
    );
    seen.push(...page.result.map((n) => n.namespace));
    cursor = page.result_info.cursor;
  } while (cursor);
  expect(new Set(seen).size).toBe(seen.length);
  expect(seen).toEqual(expect.arrayContaining(made.map((at) => at.namespace)));
});

test("a list ignores an invalid cursor and refuses a limit outside 1 to 200", async () => {
  const first = await artifacts.listNamespaces({ ...account, limit: 1 });
  const invalidCursor = await artifacts.listNamespaces({
    ...account,
    limit: 1,
    cursor: "invalid",
  });
  expect(invalidCursor.result).toEqual(first.result);
  await invalid(
    artifacts.listNamespaces({ ...account, limit: 0 }),
    "Too small: expected number to be >0",
  );
  await invalid(
    artifacts.listNamespaces({ ...account, limit: 201 }),
    "Too big: expected number to be <=200",
  );
});
