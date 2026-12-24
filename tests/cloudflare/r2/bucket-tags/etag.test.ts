import { afterAll, expect, test } from "vitest";
import { removeBuckets } from "../helpers.ts";
import { cleanUp, make, refusal } from "../bucket/support.ts";
import { deleteTags, getTags, setTags } from "./support.ts";

let name: string;
afterAll(() =>
  cleanUp(async () => {
    if (name) await deleteTags(name);
  }, removeBuckets),
);

const stale = {
  status: 412,
  code: "1019",
  message: "ETag mismatch: resource has been modified",
};

test("PUT and DELETE with a current If-Match, quoted or not, apply, and with any other are refused with 412 1019", async () => {
  name = await make("etag");
  expect(await refusal(setTags(name, { x: "0" }, '"v1:abc"'))).toEqual(stale);
  const first = await setTags(name, { x: "1" });
  const quoted = `"${first.etag}"`;
  const second = await setTags(name, { x: "2" }, quoted);
  for (const value of [quoted, "nonsense", "*"]) {
    expect(await refusal(setTags(name, { x: "3" }, value))).toEqual(stale);
  }
  expect(await refusal(deleteTags(name, quoted))).toEqual(stale);
  expect(await getTags(name)).toEqual(second);
  const third = await setTags(name, { x: "4" }, second.etag);
  await deleteTags(name, `"${third.etag}"`);
  expect((await getTags(name)).tags).toEqual({});
});
