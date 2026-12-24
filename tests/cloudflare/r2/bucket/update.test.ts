import { afterAll, expect, test } from "vitest";
import {
  bucketCall,
  deleteObjects,
  putObject,
  removeBuckets,
  track,
  bucketName,
} from "../helpers.ts";
import { make, post, read, refusal, setClass } from "./support.ts";

const objects: [string, string[]][] = [];
afterAll(async () => {
  for (const [name, keys] of objects) await deleteObjects(name, keys);
  await removeBuckets();
});

const invalidClass = {
  status: 400,
  code: "10062",
  message: "The storage class specified is not valid.",
};

test(
  "a PATCH changes the default storage class and nothing else, and existing objects keep theirs",
  { tags: ["cost"] },
  async () => {
    const name = await make("class");
    objects.push([name, ["before", "after"]]);
    await putObject(name, "before");
    const created = await read(name);
    const { result } = (await setClass(name, "InfrequentAccess")) as any;
    expect(result).toEqual({ ...created, storage_class: "InfrequentAccess" });
    expect(await read(name)).toEqual(result);
    await putObject(name, "after");
    const listed = (await bucketCall("GET", name, "/objects")).result as {
      key: string;
      storage_class: string;
    }[];
    expect(listed.map((o) => [o.key, o.storage_class])).toEqual([
      ["after", "InfrequentAccess"],
      ["before", "Standard"],
    ]);
    await setClass(name, "Standard");
    expect(await read(name)).toEqual(created);
  },
);

test("a PATCH without the storage class header, or with an unknown or lowercase value, is refused with 400 10062 and changes nothing", async () => {
  const name = await make("badpatch");
  const before = await read(name);
  for (const value of [undefined, "Glacier", "standard"]) {
    expect(await refusal(setClass(name, value))).toEqual(invalidClass);
  }
  expect(await read(name)).toEqual(before);
});

test("a PATCH ignores a body with locationHint, name and jurisdiction, also on an eu bucket", async () => {
  const name = track(bucketName("body"), "eu");
  track(name);
  await post({ name }, "eu");
  await post({ name });
  const header = { "cf-r2-jurisdiction": "eu" };
  const before = [await read(name), await read(name, "eu")];
  const body = {
    locationHint: "apac",
    name: "bp-other-name",
    jurisdiction: "eu",
  };
  await setClass(name, "Standard", { body });
  await setClass(name, "Standard", {
    body: { ...body, jurisdiction: "default" },
    header,
  });
  expect([await read(name), await read(name, "eu")]).toEqual(before);
});
