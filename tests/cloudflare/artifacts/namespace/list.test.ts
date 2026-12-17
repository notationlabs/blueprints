import { expect, test } from "vitest";
import { account, artifacts, invalid, reserveNamespace } from "../helpers.ts";

test("list pages follow the cursor without repeating a namespace, and the last page has totals instead of a cursor", async () => {
  const made = [reserveNamespace(), reserveNamespace()];
  for (const at of made) await artifacts.createNamespace(at);

  // Other users of the account can add and remove namespaces, so only the
  // namespaces of this test are compared.
  const seen: string[] = [];
  let cursor: string | undefined;
  let last;
  do {
    last = await artifacts.listNamespaces({ ...account, limit: 1, cursor });
    seen.push(...last.result.map((n) => n.namespace));
    cursor = last.result_info.cursor;
    if (cursor) {
      expect(last.result).toHaveLength(1);
      expect(last.result_info).toEqual({ per_page: 1, count: 1, cursor });
    }
  } while (cursor);
  for (const { namespace } of made) {
    expect(seen.filter((name) => name === namespace)).toHaveLength(1);
  }
  // A full page always has a cursor, so the last page is empty.
  expect(last.result).toEqual([]);
  expect(last.result_info).toEqual({
    page: 1,
    per_page: 1,
    total_pages: expect.any(Number),
    count: 0,
    total_count: expect.any(Number),
  });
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
