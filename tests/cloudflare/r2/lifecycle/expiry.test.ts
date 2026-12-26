import {
  GetBucketLifecycleConfigurationCommand,
  HeadObjectCommand,
  PutBucketLifecycleConfigurationCommand,
} from "@aws-sdk/client-s3";
import { afterAll, describe, expect, test } from "vitest";
import {
  bucketCall,
  deleteObjects,
  makeBucket,
  putObject,
  removeBuckets,
} from "../helpers.ts";
import { s3Client } from "../rules-helpers.ts";

const keys = ["in/x", "out/x"];

describe("lifecycle rules and the S3 API", () => {
  let name: string | undefined;
  afterAll(async () => {
    if (name) await deleteObjects(name, keys);
    await removeBuckets();
  });

  test("a new object under the prefix reports its expiry", async () => {
    const s3 = await s3Client();
    name = await makeBucket("lc-expiry");
    await bucketCall("PUT", name, "/lifecycle", {
      body: {
        rules: [
          {
            id: "soon",
            enabled: true,
            conditions: { prefix: "in/" },
            deleteObjectsTransition: {
              condition: { type: "Age", maxAge: 86_400 },
            },
          },
        ],
      },
    });
    for (const key of keys) await putObject(name, key);
    const head = (Key: string) =>
      s3.send(new HeadObjectCommand({ Bucket: name, Key }));
    const inside = await head("in/x");
    const [, expiry, id] = /^expiry-date="(.+)", rule-id="(.+)"$/.exec(
      inside.Expiration!,
    )!;
    expect(id).toBe("soon");
    expect(Date.parse(expiry!) - inside.LastModified!.getTime()).toBe(
      86_400_000,
    );
    expect((await head("out/x")).Expiration).toBeUndefined();
  });

  test("an empty or omitted prefix covers every object", async () => {
    const s3 = await s3Client();
    const Bucket = name!;
    // The rule ID tells which PUT an object's expiration comes from.
    for (const [id, conditions] of [
      ["omitted", {}],
      ["empty", { prefix: "" }],
    ] as const) {
      await bucketCall("PUT", Bucket, "/lifecycle", {
        body: {
          rules: [
            {
              id,
              enabled: true,
              conditions,
              deleteObjectsTransition: {
                condition: { type: "Age", maxAge: 86_400 },
              },
            },
          ],
        },
      });
      // An upload straight after a PUT can still report the previous rule.
      for (const Key of keys) {
        await expect
          .poll(
            async () => {
              await putObject(Bucket, Key);
              const head = await s3.send(
                new HeadObjectCommand({ Bucket, Key }),
              );
              return head.Expiration;
            },
            { timeout: 30_000, interval: 2_000 },
          )
          .toContain(`rule-id="${id}"`);
      }
    }
  });

  test("the REST and S3 APIs read and replace one rule set", async () => {
    const s3 = await s3Client();
    const Bucket = await makeBucket("lc-s3");
    await bucketCall("PUT", Bucket, "/lifecycle", {
      body: {
        rules: [
          {
            id: "rest",
            enabled: true,
            conditions: { prefix: "a/" },
            deleteObjectsTransition: {
              condition: { type: "Age", maxAge: 86_400 },
            },
          },
        ],
      },
    });
    const read = await s3.send(
      new GetBucketLifecycleConfigurationCommand({ Bucket }),
    );
    expect(read.Rules).toEqual([
      {
        ID: "rest",
        Status: "Enabled",
        Filter: { Prefix: "a/" },
        Expiration: { Days: 1 },
      },
    ]);
    await s3.send(
      new PutBucketLifecycleConfigurationCommand({
        Bucket,
        LifecycleConfiguration: {
          Rules: [
            {
              ID: "s3",
              Status: "Enabled",
              Filter: { Prefix: "s/" },
              Expiration: { Days: 3 },
            },
          ],
        },
      }),
    );
    expect((await bucketCall("GET", Bucket, "/lifecycle")).result).toEqual({
      rules: [
        {
          id: "s3",
          enabled: true,
          conditions: { prefix: "s/" },
          deleteObjectsTransition: {
            condition: { type: "Age", maxAge: 259_200 },
          },
        },
      ],
    });
  });
});
