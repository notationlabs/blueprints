import { afterAll, describe, expect, test } from "vitest";
import {
  bucketCall,
  deleteObjects,
  makeBucket,
  putObject,
  removeBuckets,
  settle,
} from "../helpers.ts";
import { pause } from "../rules-helpers.ts";

interface Job {
  id: string;
  status: string;
  prefixDelete?: { deletedObjects: number; isBucketClear: boolean };
  storageClassMigration?: { migratedObjects: number; skippedObjects: number };
}

const keys = ["held/a", "free/b"];
const hold = (prefix: string, enabled = true) => ({
  id: "hold",
  enabled,
  prefix,
  condition: { type: "Indefinite" },
});

describe("bucket jobs under lock rules", () => {
  const names: string[] = [];
  const bucket = async (label: string, ...rules: object[]) => {
    const name = await makeBucket(label);
    names.push(name);
    for (const key of keys) await putObject(name, key);
    await bucketCall("PUT", name, "/lock", { body: { rules } });
    return name;
  };
  // Starts a job and waits for it to finish.
  const run = async (name: string, body: object) => {
    let job = (await bucketCall<Job>("POST", name, "/jobs", { body })).result;
    for (let tries = 0; ["ENQUEUED", "RUNNING"].includes(job.status); tries++) {
      if (tries > 100) throw new Error(`job ${job.id} is ${job.status}`);
      await pause(3000);
      job = (
        await bucketCall<Job>("GET", name, "/jobs/{job_id}", {
          path: { job_id: job.id },
        })
      ).result;
    }
    return job;
  };
  const empty = (name: string, prefix = "") =>
    run(name, { jobType: "prefixDelete", prefix });
  const listed = async (name: string) =>
    (
      await bucketCall<{ key: string; storage_class: string }[]>(
        "GET",
        name,
        "/objects",
      )
    ).result.map(({ key, storage_class }) => `${key} ${storage_class}`);

  afterAll(async () => {
    for (const name of names) {
      await settle(bucketCall("DELETE", name, "/lock"));
      await deleteObjects(name, keys);
    }
    await removeBuckets();
  });

  test("emptying leaves locked objects and reports success", async () => {
    const name = await bucket("lock-job", hold("held/"));
    expect(await empty(name, "held/")).toMatchObject({
      status: "COMPLETED",
      prefixDelete: { deletedObjects: 0 },
    });
    const job = await empty(name);
    expect(job).toMatchObject({
      status: "COMPLETED",
      prefixDelete: { deletedObjects: 1, isBucketClear: true },
    });
    expect(await listed(name)).toEqual(["held/a Standard"]);
  });

  test("disabled and unmatched rules don't stop emptying", async () => {
    for (const rule of [hold("held/", false), hold("other/")]) {
      const name = await bucket("lock-job-off", rule);
      expect(await empty(name)).toMatchObject({
        status: "COMPLETED",
        prefixDelete: { deletedObjects: 2, isBucketClear: true },
      });
      expect(await listed(name)).toEqual([]);
    }
  });

  test(
    "a storage class migration skips locked objects",
    { tags: ["cost"] },
    async () => {
      const name = await bucket("lock-migrate", hold("held/"));
      const job = await run(name, {
        jobType: "storageClassMigration",
        sourceStorageClass: "Standard",
        destinationStorageClass: "InfrequentAccess",
      });
      expect(job).toMatchObject({
        status: "COMPLETED",
        storageClassMigration: { migratedObjects: 1, skippedObjects: 1 },
      });
      expect(await listed(name)).toEqual([
        "free/b InfrequentAccess",
        "held/a Standard",
      ]);
    },
  );
});
