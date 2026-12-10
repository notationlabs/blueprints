import { afterAll, beforeAll, expect, test } from "vitest";
import {
  accountId,
  bytes,
  kv,
  listedKeys,
  makeNamespace,
  removeNamespaces,
  until,
} from "./helpers.ts";

let namespace_id: string;
const ns = () => ({ account_id: accountId, namespace_id });

// Keys that mix case, digits, punctuation, `/`, a space, non-ASCII and
// emoji. `Ａ` (U+FF21) and `�` (U+FFFD) are single UTF-16 code units above
// the surrogates that encode `😀` (U+1F600), so UTF-16 order puts `😀`
// before them and UTF-8 order after them.
const keys = [
  "A",
  "a",
  "B",
  "b",
  "Z",
  "z",
  "0",
  "9",
  "10",
  "/",
  "a/b",
  "a b",
  "a-b",
  "a.b",
  "a_b",
  "aa",
  "aＡ",
  "a😀",
  "_",
  "~",
  "é",
  "é",
  "€",
  "Ａ",
  "�",
  "😀",
  "👨‍👩‍👧",
];

// Compares by UTF-8 bytes, which is the same order as by code points.
const byUtf8 = (a: string, b: string) =>
  Buffer.compare(Buffer.from(a), Buffer.from(b));

// JavaScript's default comparison, by UTF-16 code units.
const byUtf16 = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

const sortedByUtf8 = [...keys].sort(byUtf8);

beforeAll(async () => {
  namespace_id = await makeNamespace("value-order");
  await kv.putValues({
    ...ns(),
    body: keys.map((key) => ({ key, value: bytes("x") })),
  });
  // Waits until the key list shows every key.
  await until(
    () => listedKeys(namespace_id),
    (listed) => listed.length === keys.length,
  );
});
afterAll(removeNamespaces);

const names = (page: { result: { name: string }[] }) =>
  page.result.map((key) => key.name);

test("the key list is sorted by the UTF-8 bytes of the names, which is code point order: case-sensitive with uppercase first, and 😀 after Ａ and �, unlike UTF-16 order", async () => {
  const listed = (await listedKeys(namespace_id)).map((key) => key.name);
  expect(listed).toEqual(sortedByUtf8);
  expect(listed).not.toEqual([...keys].sort(byUtf16));
  expect(listed.indexOf("B")).toBeLessThan(listed.indexOf("a"));
  expect(listed.indexOf("10")).toBeLessThan(listed.indexOf("9"));
  expect(listed.indexOf("Ａ")).toBeLessThan(listed.indexOf("😀"));
  expect(listed.indexOf("aＡ")).toBeLessThan(listed.indexOf("a😀"));
});

test("pages of a limit of 10, each from the cursor of the one before, list the keys in the same order as one page", async () => {
  const paged: string[] = [];
  let cursor: string | undefined;
  do {
    const page = await kv.listKeys({ ...ns(), limit: 10, cursor });
    paged.push(...names(page));
    cursor = page.result_info.cursor || undefined;
  } while (cursor);
  expect(paged).toEqual(sortedByUtf8);
});

test("a prefix matches the leading UTF-8 bytes of the name, case-sensitively and without normalisation, and lists its keys in the same order", async () => {
  const withPrefix = async (prefix: string) =>
    (await listedKeys(namespace_id, prefix)).map((key) => key.name);
  const startsWith = (prefix: string) =>
    sortedByUtf8.filter((key) => key.startsWith(prefix));
  for (const prefix of ["a", "A", "a/", "e", "é", "😀", "👨"]) {
    expect(await withPrefix(prefix)).toEqual(startsWith(prefix));
  }
  expect(await withPrefix("a")).toEqual([
    "a",
    "a b",
    "a-b",
    "a.b",
    "a/b",
    "a_b",
    "aa",
    "aＡ",
    "a😀",
  ]);
  expect(await withPrefix("A")).toEqual(["A"]);
  expect(await withPrefix("e")).toEqual(["é"]);
});

test("a cursor holds a position in the list: sent with a prefix, it lists the prefix's keys after that position", async () => {
  const first = await kv.listKeys({ ...ns(), limit: 10 });
  expect(names(first)).toEqual(sortedByUtf8.slice(0, 10));
  const next = await kv.listKeys({
    ...ns(),
    prefix: "a",
    limit: 10,
    cursor: first.result_info.cursor,
  });
  const after = sortedByUtf8.slice(10).filter((key) => key.startsWith("a"));
  expect(after.length).toBeGreaterThan(0);
  expect(names(next)).toEqual(after);
});

// Walks the key list in pages of 10 and stops at the first key that
// `compare` puts after `target`. Answers whether it saw `target`.
async function scanFor(
  target: string,
  compare: (a: string, b: string) => number,
) {
  let cursor: string | undefined;
  do {
    const page = await kv.listKeys({ ...ns(), limit: 10, cursor });
    for (const name of names(page)) {
      if (name === target) return true;
      if (compare(name, target) > 0) return false;
    }
    cursor = page.result_info.cursor || undefined;
  } while (cursor);
  return false;
}

test("a scan that stops once a key passes its target finds every key when it compares UTF-8 bytes, and misses 😀 when it compares UTF-16 code units, as JavaScript's < does", async () => {
  for (const key of keys) {
    expect(await scanFor(key, byUtf8)).toBe(true);
  }
  expect(await scanFor("😀", byUtf16)).toBe(false);
  expect(await scanFor("a😀", byUtf16)).toBe(false);
});
