import { afterAll, expect, test } from "vitest";
import { removeBuckets } from "../helpers.ts";
import { api, cleanUp, make, refusal } from "../bucket/support.ts";
import { deleteTags, empty, getTags, setTags } from "./support.ts";

const names: string[] = [];
afterAll(() =>
  cleanUp(...names.map((name) => () => deleteTags(name)), removeBuckets),
);
async function bucket(label: string) {
  const name = await make(label);
  names.push(name);
  return name;
}

const TAGS = "/accounts/{account_id}/tags";

const matching = async (ids: string[], tag: string[]) =>
  (
    await api<{ id: string }[]>(`GET ${TAGS}/resources`, {
      query: { type: "r2_bucket", id: ids, tag },
    })
  ).result
    .map((entry) => entry.id)
    .sort();

test("tag filters match a key, any of several values or their negation, and several filters must all match", async () => {
  const one = await bucket("filter");
  const two = await bucket("filter");
  const ids = [one, two];
  await setTags(one, { env: "prod", a: "1" });
  await setTags(two, { env: "dev" });
  expect(await matching(ids, ["a"])).toEqual([one]);
  expect(await matching(ids, ["!a"])).toEqual([two]);
  expect(await matching(ids, ["env=prod,dev"])).toEqual([...ids].sort());
  expect(await matching(ids, ["env!=prod"])).toEqual([two]);
  expect(await matching(ids, ["env=prod,dev", "a=1"])).toEqual([one]);
});

test("a list with more than 20 tag filters is refused with 1010, and a filter with more than 10 values with 1013", async () => {
  const list = (tag: string[]) =>
    api(`GET ${TAGS}/resources`, { query: { type: "r2_bucket", tag } });
  const filters = (n: number) => Array.from({ length: n }, (_, i) => `k${i}`);
  await list(filters(20));
  expect(await refusal(list(filters(21)))).toEqual({
    status: 400,
    code: "1010",
    message: "too many tag filters (maximum 20)",
  });
  await list([`k=${filters(10).join(",")}`]);
  expect(await refusal(list([`k=${filters(11).join(",")}`]))).toEqual({
    status: 400,
    code: "1013",
    message: "too many OR values in tag filter (maximum 10)",
  });
});

test("a PUT with an empty tag key is refused and keeps the tags", async () => {
  const name = await bucket("emptykey");
  await setTags(name, { x: "1" });
  expect(await refusal(setTags(name, { "": "1" }))).toEqual({
    status: 400,
    code: "1014",
    message: "Invalid tag key",
  });
  expect((await getTags(name)).tags).toEqual({ x: "1" });
});

test("a DELETE that names the bucket in a JSON body removes its tags", async () => {
  const name = await bucket("bodydelete");
  await setTags(name, { x: "1" });
  await api(`DELETE ${TAGS}`, {
    body: { resource_type: "r2_bucket", resource_id: name },
  });
  expect(await getTags(name)).toEqual(empty(name));
});
