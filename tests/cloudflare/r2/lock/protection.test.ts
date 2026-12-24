import {
  DeleteObjectCommand,
  DeleteObjectsCommand,
  PutObjectCommand,
} from "@aws-sdk/client-s3";
import { afterAll, describe, expect, test } from "vitest";
import {
  bucketCall,
  deleteObjects,
  makeBucket,
  putObject,
  removeBuckets,
  settle,
} from "../helpers.ts";
import { pause, refused, s3Client } from "../rules-helpers.ts";

const indefinite = (id: string, prefix: string, enabled = true) => ({
  id,
  enabled,
  prefix,
  condition: { type: "Indefinite" },
});
const short = (id: string, prefix: string, maxAgeSeconds: number) => ({
  id,
  enabled: true,
  prefix,
  condition: { type: "Age", maxAgeSeconds },
});
const locked = "The object is locked by the bucket policy.";

describe("locked objects", () => {
  const made: { name: string; keys: string[] }[] = [];
  const bucket = async (label: string, keys: string[]) => {
    const name = await makeBucket(label);
    made.push({ name, keys });
    for (const key of keys) await putObject(name, key);
    return name;
  };
  const lock = (name: string, ...rules: object[]) =>
    bucketCall("PUT", name, "/lock", { body: { rules } });
  const remove = (name: string, object_key: string) =>
    bucketCall("DELETE", name, "/objects/{object_key}", {
      path: { object_key },
    });
  const keysOf = async (name: string) =>
    (
      await bucketCall<{ key: string; size: number }[]>("GET", name, "/objects")
    ).result.map(({ key, size }) => `${key}:${size}`);

  afterAll(async () => {
    for (const { name, keys } of made) {
      await settle(bucketCall("DELETE", name, "/lock"));
      await deleteObjects(name, keys);
    }
    await removeBuckets();
  });

  test("REST and S3 writes to a locked object are refused", async () => {
    const s3 = await s3Client();
    const name = await bucket("lock-held", ["p/a"]);
    await lock(name, indefinite("hold", "p/"));
    // The REST API refuses a delete with status 200 and `success: false`.
    await refused(remove(name, "p/a"), 200, 10069, locked);
    await refused(putObject(name, "p/a", "longer"), 409, 10069, locked);
    await refused(
      bucketCall("DELETE", name, "/objects", { body: ["p/a"] }),
      200,
      10069,
      locked,
    );
    const s3Refusal = {
      name: "ObjectLockedByBucketPolicy",
      $metadata: { httpStatusCode: 409 },
    };
    const target = { Bucket: name, Key: "p/a" };
    await expect(
      s3.send(new PutObjectCommand({ ...target, Body: "longer" })),
    ).rejects.toMatchObject(s3Refusal);
    await expect(
      s3.send(new DeleteObjectCommand(target)),
    ).rejects.toMatchObject(s3Refusal);
    const batch = await s3.send(
      new DeleteObjectsCommand({
        Bucket: name,
        Delete: { Objects: [{ Key: "p/a" }] },
      }),
    );
    expect(batch.Errors).toEqual([
      expect.objectContaining({
        Key: "p/a",
        Code: "ObjectLockedByBucketPolicy",
      }),
    ]);
    expect(await keysOf(name)).toEqual(["p/a:1"]);
    await putObject(name, "p/new");
    made.at(-1)!.keys.push("p/new");
    expect(await keysOf(name)).toEqual(["p/a:1", "p/new:1"]);
    await refused(remove(name, "p/new"), 200, 10069);
  });

  test("removing the rules or disabling them unlocks an object", async () => {
    const name = await bucket("lock-off", ["p/a", "p/b"]);
    await lock(name, indefinite("hold", "p/"));
    await refused(remove(name, "p/a"), 200, 10069);
    await bucketCall("DELETE", name, "/lock");
    await remove(name, "p/a");
    await lock(name, indefinite("hold", "p/", false));
    await remove(name, "p/b");
    expect(await keysOf(name)).toEqual([]);
  });

  test("an age rule counts from the upload, and covers older objects", async () => {
    const name = await bucket("lock-age", ["old", "older"]);
    await pause(20_000);
    await putObject(name, "new");
    made.at(-1)!.keys.push("new");
    await lock(name, short("age", "", 15));
    // Both were uploaded more than 15 seconds ago.
    await remove(name, "old");
    await refused(remove(name, "new"), 200, 10069);
    await lock(name, short("age", "", 3600));
    await refused(remove(name, "older"), 200, 10069);
    await lock(name, short("age", "", 15));
    await pause(20_000);
    await remove(name, "new");
    expect(await keysOf(name)).toEqual(["older:1"]);
  });

  test("the longest of overlapping rules applies", async () => {
    const name = await bucket("lock-overlap", ["p/a"]);
    // The longer retention is on the shorter prefix.
    await lock(name, indefinite("long", ""), short("short", "p/", 5));
    await pause(10_000);
    await refused(remove(name, "p/a"), 200, 10069);
    await lock(name, indefinite("long", "", false), short("short", "p/", 5));
    await remove(name, "p/a");
    expect(await keysOf(name)).toEqual([]);
  });
});
