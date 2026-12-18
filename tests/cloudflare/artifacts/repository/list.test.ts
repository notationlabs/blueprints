import { expect, test } from "vitest";
import { artifacts, invalid, reserveNamespace } from "../helpers.ts";

async function repositories(...names: string[]) {
  const at = reserveNamespace();
  for (const name of names) {
    await artifacts.createRepository({ ...at, name });
  }
  type Options = Omit<
    Parameters<typeof artifacts.listRepositories>[0],
    "account_id" | "namespace"
  >;
  const list = async (options: Options = {}) =>
    (await artifacts.listRepositories({ ...at, ...options })).result.map(
      (r) => r.name,
    );
  return { at, names: list };
}

test("list pages follow the cursor in name order, and the last page has totals instead of a cursor", async () => {
  const { at } = await repositories("b", "c", "a");
  const options = { ...at, sort: "name", direction: "asc", limit: 2 } as const;
  const first = await artifacts.listRepositories(options);
  expect(first.result.map((r) => r.name)).toEqual(["a", "b"]);
  expect(first.result_info).toEqual({
    per_page: 2,
    count: 2,
    cursor: expect.any(String),
  });
  const second = await artifacts.listRepositories({
    ...options,
    cursor: first.result_info.cursor,
  });
  expect(second.result.map((r) => r.name)).toEqual(["c"]);
  expect(second.result_info).toEqual({
    page: 1,
    per_page: 2,
    total_pages: 2,
    count: 1,
    total_count: 3,
  });

  // A full page has a cursor even when no more repositories follow.
  const full = await artifacts.listRepositories({ ...options, limit: 3 });
  expect(full.result).toHaveLength(3);
  expect(full.result_info.cursor).toEqual(expect.any(String));
  const empty = await artifacts.listRepositories({
    ...options,
    limit: 3,
    cursor: full.result_info.cursor,
  });
  expect(empty.result).toEqual([]);
  expect(empty.result_info.cursor).toBeUndefined();
});

test("search matches part of a name ignoring case, and treats % as a literal", async () => {
  const { names } = await repositories("First-app", "second-app", "other");
  expect((await names({ search: "APP" })).sort()).toEqual([
    "First-app",
    "second-app",
  ]);
  expect(await names({ search: "first" })).toEqual(["First-app"]);
  expect(await names({ search: "f%app" })).toEqual([]);
});

test("the list puts the newest repository first by default and can sort by name or creation in either direction", async () => {
  const { names } = await repositories("b", "c", "a");
  expect(await names()).toEqual(["a", "c", "b"]);
  expect(await names({ direction: "asc" })).toEqual(["b", "c", "a"]);
  expect(await names({ sort: "name" })).toEqual(["c", "b", "a"]);
  expect(await names({ sort: "name", direction: "asc" })).toEqual([
    "a",
    "b",
    "c",
  ]);
});

test("the list ignores an invalid cursor and refuses other invalid parameters", async () => {
  const { at, names } = await repositories("a", "b");
  expect(await names({ cursor: "invalid" })).toEqual(await names());
  for (const [options, message] of [
    [{ limit: 0 }, "Too small: expected number to be >0"],
    [{ limit: 201 }, "Too big: expected number to be <=200"],
    [{ sort: "size" }, "Invalid option: {reason}"],
    [{ direction: "up" }, "Invalid option: {reason}"],
  ] as const) {
    await invalid(
      artifacts.listRepositories({ ...at, ...options } as never),
      message,
    );
  }
});
