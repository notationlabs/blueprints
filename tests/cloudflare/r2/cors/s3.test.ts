import {
  DeleteBucketCorsCommand,
  GetBucketCorsCommand,
  PutBucketCorsCommand,
} from "@aws-sdk/client-s3";
import { afterAll, describe, expect, test } from "vitest";
import { bucketCall, makeBucket, removeBuckets } from "../helpers.ts";
import { refused, s3Client } from "../rules-helpers.ts";

describe("CORS through the S3 API", () => {
  afterAll(removeBuckets);

  test("the REST and S3 APIs read, replace and delete one policy", async () => {
    const s3 = await s3Client();
    const Bucket = await makeBucket("cors-s3");
    await s3.send(
      new PutBucketCorsCommand({
        Bucket,
        CORSConfiguration: {
          CORSRules: [
            {
              ID: "s3",
              AllowedMethods: ["GET"],
              AllowedOrigins: ["https://s3.example.com"],
              AllowedHeaders: ["x-a"],
              ExposeHeaders: ["ETag"],
              MaxAgeSeconds: 5,
            },
          ],
        },
      }),
    );
    expect((await bucketCall("GET", Bucket, "/cors")).result).toEqual({
      rules: [
        {
          id: "s3",
          allowed: {
            methods: ["GET"],
            origins: ["https://s3.example.com"],
            headers: ["x-a"],
          },
          exposeHeaders: ["ETag"],
          maxAgeSeconds: 5,
        },
      ],
    });
    const rule = {
      id: "rest",
      allowed: { methods: ["PUT"], origins: ["https://rest.example.com"] },
    };
    await bucketCall("PUT", Bucket, "/cors", { body: { rules: [rule] } });
    const read = await s3.send(new GetBucketCorsCommand({ Bucket }));
    expect(read.CORSRules).toEqual([
      {
        ID: "rest",
        AllowedMethods: ["PUT"],
        AllowedOrigins: ["https://rest.example.com"],
      },
    ]);
    await s3.send(new DeleteBucketCorsCommand({ Bucket }));
    await refused(bucketCall("GET", Bucket, "/cors"), 404, 10059);
  });
});
