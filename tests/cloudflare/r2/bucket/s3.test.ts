import {
  GetBucketCorsCommand,
  GetBucketLifecycleConfigurationCommand,
  PutBucketCorsCommand,
  PutBucketLifecycleConfigurationCommand,
  PutObjectCommand,
} from "@aws-sdk/client-s3";
import { afterAll, expect, test } from "vitest";
import {
  bucketCall,
  bucketName,
  deleteObjects,
  removeBuckets,
  track,
} from "../helpers.ts";
import { s3 } from "./s3.ts";
import { make, read } from "./support.ts";

afterAll(removeBuckets);

test("CORS and lifecycle rules written through S3 or REST replace each other and are read through both", async () => {
  const name = await make("s3");
  const client = await s3();
  await client.send(
    new PutBucketCorsCommand({
      Bucket: name,
      CORSConfiguration: {
        CORSRules: [
          {
            ID: "s3",
            AllowedMethods: ["PUT"],
            AllowedOrigins: ["https://a.example"],
            AllowedHeaders: ["x-a"],
            ExposeHeaders: ["etag"],
            MaxAgeSeconds: 5,
          },
        ],
      },
    }),
  );
  expect((await bucketCall("GET", name, "/cors")).result).toEqual({
    rules: [
      {
        id: "s3",
        allowed: {
          methods: ["PUT"],
          origins: ["https://a.example"],
          headers: ["x-a"],
        },
        exposeHeaders: ["etag"],
        maxAgeSeconds: 5,
      },
    ],
  });
  await bucketCall("PUT", name, "/cors", {
    body: {
      rules: [
        {
          id: "rest",
          allowed: { methods: ["GET"], origins: ["https://b.example"] },
        },
      ],
    },
  });
  expect(
    (await client.send(new GetBucketCorsCommand({ Bucket: name }))).CORSRules,
  ).toEqual([
    {
      ID: "rest",
      AllowedMethods: ["GET"],
      AllowedOrigins: ["https://b.example"],
    },
  ]);

  await client.send(
    new PutBucketLifecycleConfigurationCommand({
      Bucket: name,
      LifecycleConfiguration: {
        Rules: [
          {
            ID: "s3",
            Status: "Enabled",
            Filter: { Prefix: "p/" },
            Expiration: { Days: 3 },
          },
        ],
      },
    }),
  );
  expect((await bucketCall("GET", name, "/lifecycle")).result).toEqual({
    rules: [
      {
        id: "s3",
        enabled: true,
        conditions: { prefix: "p/" },
        deleteObjectsTransition: { condition: { type: "Age", maxAge: 259200 } },
      },
    ],
  });
  await bucketCall("PUT", name, "/lifecycle", {
    body: {
      rules: [
        {
          id: "rest",
          enabled: true,
          conditions: { prefix: "r/" },
          deleteObjectsTransition: {
            condition: { type: "Age", maxAge: 86400 },
          },
        },
      ],
    },
  });
  const rules = (
    await client.send(
      new GetBucketLifecycleConfigurationCommand({ Bucket: name }),
    )
  ).Rules!;
  expect(rules.map((r) => r.ID)).toEqual(["rest"]);
});

test("an S3 upload with cf-create-bucket-if-missing creates a Standard bucket with the default lifecycle rule", async () => {
  const name = track(bucketName("auto"));
  const client = await s3();
  const command = new PutObjectCommand({ Bucket: name, Key: "k", Body: "x" });
  command.middlewareStack.add(
    (next) => async (args: any) => {
      args.request.headers["cf-create-bucket-if-missing"] = "true";
      return next(args);
    },
    { step: "build" },
  );
  await client.send(command);
  try {
    expect(await read(name)).toMatchObject({
      name,
      storage_class: "Standard",
      jurisdiction: "default",
    });
    expect((await bucketCall("GET", name, "/lifecycle")).result).toMatchObject({
      rules: [{ id: "Default Multipart Abort Rule" }],
    });
  } finally {
    await deleteObjects(name, ["k"]);
  }
});
