import { afterAll, expect, test } from "vitest";
import { bucketCall, bucketName, removeBuckets, track } from "../helpers.ts";
import { make, post, read, refusal } from "./support.ts";

afterAll(removeBuckets);

const exists = {
  status: 409,
  code: "10004",
  message: "The bucket you tried to create already exists, and you own it.",
};
const invalidClass = {
  status: 400,
  code: "10062",
  message: "The storage class specified is not valid.",
};
const malformed = {
  status: 400,
  code: "10040",
  message: "The JSON you provided was not well formed.",
};

test("a POST with only a name makes a Standard bucket in the default jurisdiction, and the POST and GET answers have the same five properties", async () => {
  const name = track(bucketName("post"));
  const { result } = await post({ name });
  expect(Object.keys(result).sort()).toEqual([
    "creation_date",
    "jurisdiction",
    "location",
    "name",
    "storage_class",
  ]);
  expect(result).toMatchObject({
    name,
    storage_class: "Standard",
    jurisdiction: "default",
  });
  expect(result.location).toMatch(/^(APAC|EEUR|ENAM|WEUR|WNAM|OC)$/);
  expect(Date.parse(result.creation_date)).not.toBeNaN();
  expect(await read(name)).toEqual(result);
});

test("a PUT by name makes a Standard bucket without the storage class header", async () => {
  const name = track(bucketName("put"));
  const { result } = (await bucketCall("PUT", name)) as any;
  expect(result).toMatchObject({
    name,
    storage_class: "Standard",
    jurisdiction: "default",
  });
  expect(await read(name)).toEqual(result);
});

test(
  "POST and PUT make an InfrequentAccess bucket",
  { tags: ["cost"] },
  async () => {
    const posted = await make("ia-post", { storageClass: "InfrequentAccess" });
    const put = track(bucketName("ia-put"));
    await bucketCall("PUT", put, "", {
      header: { "cf-r2-storage-class": "InfrequentAccess" },
    });
    for (const name of [posted, put]) {
      expect((await read(name)).storage_class).toBe("InfrequentAccess");
    }
  },
);

test("creating an existing name again with POST or PUT is refused with 409 10004 and changes nothing, whatever the class and hint", async () => {
  const name = await make("again");
  const cors = { rules: [{ allowed: { methods: ["GET"], origins: ["*"] } }] };
  await bucketCall("PUT", name, "/cors", { body: cors });
  const before = await read(name);
  for (const body of [
    {},
    { storageClass: "InfrequentAccess", locationHint: "apac" },
  ]) {
    expect(await refusal(post({ name, ...body }))).toEqual(exists);
  }
  for (const value of [undefined, "Standard", "InfrequentAccess"]) {
    const header = { "cf-r2-storage-class": value };
    expect(await refusal(bucketCall("PUT", name, "", { header }))).toEqual(
      exists,
    );
  }
  expect(await read(name)).toEqual(before);
  expect((await bucketCall("GET", name, "/cors")).result).toEqual(cors);
});

test("a POST without a name, or with an unknown storage class, is refused with 400 10040", async () => {
  expect(await refusal(post({}))).toEqual(malformed);
  const name = track(bucketName("badclass"));
  expect(await refusal(post({ name, storageClass: "Glacier" }))).toEqual(
    malformed,
  );
  expect((await refusal(bucketCall("GET", name))).code).toBe("10006");
});

test("a PUT with an unknown storage class is refused with 400 10062 and creates nothing", async () => {
  const name = track(bucketName("badclass"));
  const header = { "cf-r2-storage-class": "Glacier" };
  expect(await refusal(bucketCall("PUT", name, "", { header }))).toEqual(
    invalidClass,
  );
  expect((await refusal(bucketCall("GET", name))).code).toBe("10006");
});
