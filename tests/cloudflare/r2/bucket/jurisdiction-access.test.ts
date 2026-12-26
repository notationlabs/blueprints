import { HeadBucketCommand } from "@aws-sdk/client-s3";
import { afterAll, expect, test } from "vitest";
import {
  bucketName,
  removeBuckets,
  settle,
  type Jurisdiction,
} from "../helpers.ts";
import { s3 } from "./s3.ts";
import { api, make } from "./support.ts";

const script_name = bucketName("worker-eu");

afterAll(async () => {
  await settle(
    api("DELETE /accounts/{account_id}/workers/scripts/{script_name}", {
      path: { script_name },
      query: { force: true },
    }),
  );
  await removeBuckets();
});

// The HTTP status of a HeadBucket sent to the endpoint of a jurisdiction.
async function head(name: string, jurisdiction?: Jurisdiction) {
  const client = await s3(jurisdiction);
  try {
    const answer = await client.send(new HeadBucketCommand({ Bucket: name }));
    return answer.$metadata.httpStatusCode;
  } catch (error: any) {
    return error.$metadata?.httpStatusCode as number;
  }
}

test("the S3 API finds a bucket only through the endpoint of its jurisdiction", async () => {
  const eu = await make("s3eu", {}, "eu");
  const plain = await make("s3default");
  expect(await head(eu, "eu")).toBe(200);
  expect(await head(eu)).toBe(404);
  expect(await head(plain)).toBe(200);
  expect(await head(plain, "eu")).toBe(404);
});

test("a Worker can't bind an eu bucket without naming the jurisdiction", async () => {
  const name = await make("boundeu", {}, "eu");
  const upload = (binding: Record<string, string>) =>
    settle(
      api("PUT /accounts/{account_id}/workers/scripts/{script_name}", {
        path: { script_name },
        part: {
          metadata: {
            main_module: "index.js",
            compatibility_date: "2026-01-01",
            bindings: [
              { type: "r2_bucket", name: "B", bucket_name: name, ...binding },
            ],
          },
          "index.js": new File(
            ["export default { fetch: () => new Response() };"],
            "index.js",
            {
              type: "application/javascript+module",
            },
          ),
        },
      }),
    );
  const without = await upload({});
  expect(without.ok ? "accepted" : without.error.message).toContain(
    `R2 bucket '${name}' not found.`,
  );
  const named = await upload({ jurisdiction: "eu" });
  expect(named.ok ? "accepted" : named.error.message).toBe("accepted");
});
