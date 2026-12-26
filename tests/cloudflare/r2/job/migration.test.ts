import { afterAll, expect, test } from "vitest";
import {
  bucketCall,
  deleteObjects,
  putObject,
  removeBuckets,
} from "../helpers.ts";
import { make, read, setClass } from "../bucket/support.ts";
import { finished, listJobs, start, startRefused } from "./support.ts";

const names: string[] = [];
afterAll(async () => {
  for (const name of names) await deleteObjects(name, ["ia", "std"]);
  await removeBuckets();
});

const migration = (classes: Record<string, string> = {}) => ({
  jobType: "storageClassMigration",
  ...classes,
});
const classes = async (name: string) =>
  (
    (await bucketCall("GET", name, "/objects")).result as {
      storage_class: string;
    }[]
  ).map((o) => o.storage_class);

test(
  "a migration without classes moves InfrequentAccess objects to Standard, keeps the bucket's default, and refuses a second one while active",
  { tags: ["cost"] },
  async () => {
    const name = await make("migrate");
    names.push(name);
    await putObject(name, "std");
    await setClass(name, "InfrequentAccess");
    await putObject(name, "ia");
    expect(await classes(name)).toEqual(["InfrequentAccess", "Standard"]);
    const job = await start(name, migration());
    expect(job).toMatchObject({
      jobType: "storageClassMigration",
      status: "ENQUEUED",
      storageClassMigration: {
        sourceStorageClass: "InfrequentAccess",
        destinationStorageClass: "Standard",
        migratedObjects: 0,
      },
    });
    expect(await startRefused(name, migration())).toEqual({
      status: 400,
      code: "10078",
      message:
        "Invalid Bucket Job Configuration: A storage class migration job is already active for this bucket",
    });
    expect(await finished(name, job.id)).toMatchObject({
      status: "COMPLETED",
      storageClassMigration: {
        migratedObjects: 1,
        migratedBytes: 1,
        skippedObjects: 0,
        failedObjects: 0,
      },
    });
    expect(await classes(name)).toEqual(["Standard", "Standard"]);
    expect((await read(name)).storage_class).toBe("InfrequentAccess");
  },
);

test("a migration with equal classes, one class, an unknown class or a prefix, and a prefixDelete with a class, are refused with 400 10040", async () => {
  const name = await make("badmigrate");
  for (const body of [
    migration({
      sourceStorageClass: "Standard",
      destinationStorageClass: "Standard",
    }),
    migration({ sourceStorageClass: "InfrequentAccess" }),
    migration({ destinationStorageClass: "Standard" }),
    migration({
      sourceStorageClass: "Glacier",
      destinationStorageClass: "Standard",
    }),
    migration({ prefix: "x/" }),
    { jobType: "prefixDelete", prefix: "x/", sourceStorageClass: "Standard" },
    {
      jobType: "prefixDelete",
      prefix: "x/",
      destinationStorageClass: "Standard",
    },
  ]) {
    expect(await startRefused(name, body), JSON.stringify(body)).toEqual({
      status: 400,
      code: "10040",
      message: "The JSON you provided was not well formed.",
    });
  }
  expect(await listJobs(name)).toEqual({ jobs: [] });
});
