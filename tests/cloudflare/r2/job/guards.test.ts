import { afterAll, expect, test } from "vitest";
import {
  accountId,
  bucketCall,
  deleteObjects,
  putObject,
  removeBuckets,
} from "../helpers.ts";
import {
  allow,
  catalog,
  cleanUp,
  make,
  makeQueue,
  notifications,
  removeQueues,
} from "../bucket/support.ts";
import { emptyJob, keys, start, startRefused } from "./support.ts";

const locked: string[] = [];
const catalogs: string[] = [];
afterAll(() =>
  cleanUp(
    ...locked.map((name) => async () => {
      await allow(bucketCall("DELETE", name, "/lock"), "10006");
      await deleteObjects(name, ["locked/a", "free/b"]);
    }),
    ...catalogs.map(
      (name) => () => allow(catalog("POST", name, "/delete"), "40401"),
    ),
    removeBuckets,
    removeQueues,
  ),
);

test("with a notification rule, emptying the bucket is refused with 409 10083, and a job with a prefix runs", async () => {
  const name = await make("notified");
  await notifications("PUT", name, await makeQueue(), {
    body: { rules: [{ actions: ["PutObject"], prefix: "n/" }] },
  });
  expect(await startRefused(name, emptyJob())).toEqual({
    status: 409,
    code: "10083",
    message: `Remove all event notification rules from bucket (${name}) before emptying it (account ${accountId}).`,
  });
  expect((await start(name, emptyJob("n/"))).status).toBe("COMPLETED");
});

test("with a data catalog and the cf-r2-data-catalog-check header, emptying is refused with 409 10081, and without the header it runs", async () => {
  const name = await make("cataloged");
  catalogs.push(name);
  await putObject(name, "x");
  await catalog("POST", name, "/enable");
  try {
    const header = { "cf-r2-data-catalog-check": "true" };
    expect(await startRefused(name, emptyJob(), header)).toEqual({
      status: 409,
      code: "10081",
      message:
        "Data Catalog is enabled for this bucket. This operation could leave your bucket's Data Catalog in an invalid state.",
    });
    expect((await start(name, emptyJob("zz/"), header)).status).toBe(
      "COMPLETED",
    );
    expect(await keys(name)).toContain("x");
    expect((await start(name, emptyJob())).status).toBe("COMPLETED");
    expect(await keys(name)).not.toContain("x");
  } finally {
    await deleteObjects(name, ["x"]);
  }
});

test("lock rules don't refuse a job: emptying is COMPLETED, deletes the unlocked object and keeps the locked one", async () => {
  const name = await make("locked");
  locked.push(name);
  await putObject(name, "locked/a");
  await putObject(name, "free/b");
  await bucketCall("PUT", name, "/lock", {
    body: {
      rules: [
        {
          id: "r",
          enabled: true,
          prefix: "locked/",
          condition: { type: "Indefinite" },
        },
      ],
    },
  });
  const job = await start(name, emptyJob());
  expect(job).toMatchObject({
    status: "COMPLETED",
    prefixDelete: { deletedObjects: 1, isBucketClear: true },
  });
  expect(await keys(name)).toEqual(["locked/a"]);
  expect(await start(name, emptyJob("locked/"))).toMatchObject({
    status: "COMPLETED",
    prefixDelete: { deletedObjects: 0 },
  });
  expect(await keys(name)).toEqual(["locked/a"]);
});
