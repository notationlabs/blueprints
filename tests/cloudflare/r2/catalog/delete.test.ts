import { afterAll, expect, test } from "vitest";
import { bucketCall, failure, putObject, settle } from "../helpers.ts";
import {
  cleanUp,
  deleteCatalog,
  disable,
  enable,
  listCatalogs,
  makeCatalogBucket,
  makeNamespace,
  readCatalog,
  trackObject,
} from "./setup.ts";

afterAll(cleanUp, 120_000);

const gone = { status: 404, code: "40401" };

test("delete removes a catalog, enabled or disabled, and keeps the bucket's objects, and a new enable gives a new ID", async () => {
  const bucket = await makeCatalogBucket();
  trackObject(bucket, "kept.txt");
  await putObject(bucket, "kept.txt", "kept");
  const ids: string[] = [];
  for (const disabled of [false, true]) {
    ids.push((await enable(bucket)).result.id);
    if (disabled) await disable(bucket);
    await deleteCatalog(bucket);
    expect(await failure(readCatalog(bucket))).toMatchObject(gone);
    expect(await failure(deleteCatalog(bucket))).toMatchObject(gone);
  }
  ids.push((await enable(bucket)).result.id);
  expect(new Set(ids).size).toBe(3);
  const read = await bucketCall("GET", bucket, "/objects/{object_key}", {
    path: { object_key: "kept.txt" },
  });
  expect(JSON.stringify(read)).toContain("kept");
});

test("a catalog with a namespace is deleted only with force", async () => {
  const bucket = await makeCatalogBucket();
  await enable(bucket);
  await makeNamespace(bucket, "one");
  const full = { status: 409, code: "10409" };
  for (const query of [undefined, { force: false }]) {
    expect(await failure(deleteCatalog(bucket, query))).toMatchObject(full);
  }
  await disable(bucket);
  expect(await failure(deleteCatalog(bucket))).toMatchObject(full);
  await deleteCatalog(bucket, { force: true });
  expect(await failure(readCatalog(bucket))).toMatchObject(gone);
});

test(
  "deleting an empty bucket leaves its catalog, which a bucket recreated under the name gets",
  { timeout: 240_000 },
  async () => {
    const bucket = await makeCatalogBucket();
    const { id } = (await enable(bucket)).result;
    await bucketCall("DELETE", bucket);
    expect(await readCatalog(bucket)).toMatchObject({ id, status: "active" });
    expect((await listCatalogs()).map((catalog) => catalog.bucket)).toContain(
      bucket,
    );
    expect(await failure(enable(bucket))).toMatchObject({
      status: 404,
      code: "40406",
    });
    await expect
      .poll(async () => (await settle(bucketCall("PUT", bucket))).ok, {
        timeout: 150_000,
        interval: 5_000,
      })
      .toBe(true);
    expect(await readCatalog(bucket)).toMatchObject({ id, status: "active" });
    expect((await enable(bucket)).result.id).toBe(id);
  },
);
