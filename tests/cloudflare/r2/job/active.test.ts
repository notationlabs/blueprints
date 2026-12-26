import { PutObjectCommand } from "@aws-sdk/client-s3";
import { afterAll, expect, test } from "vitest";
import {
  bucketCall,
  deleteObjects,
  putObject,
  removeBuckets,
  settle,
} from "../helpers.ts";
import { s3 } from "../bucket/s3.ts";
import { cleanUp, make, refusal } from "../bucket/support.ts";
import { emptyJob, finished, keys, listJobs, start } from "./support.ts";

let name: string;
// A job empties the bucket, as deleting 1500 objects one by one would pass the
// rate limit of the REST API.
async function empty(bucket: string) {
  const job = await settle(start(bucket, emptyJob()));
  if (job.ok) await finished(bucket, job.body.id);
  else if (job.error.code !== "10006") throw new Error(job.error.message);
}
afterAll(() =>
  cleanUp(async () => {
    if (name) await empty(name);
  }, removeBuckets),
);

test("a job over 1500 objects is ENQUEUED, later uploads survive it, and more jobs are accepted while it is active", async () => {
  name = await make("active");
  const client = await s3();
  const all = Array.from({ length: 1500 }, (_, i) => `k/${i}`);
  for (let i = 0; i < all.length; i += 100) {
    await Promise.all(
      all
        .slice(i, i + 100)
        .map((Key) =>
          client.send(new PutObjectCommand({ Bucket: name, Key, Body: "x" })),
        ),
    );
  }
  const job = await start(name, emptyJob());
  expect(job).toMatchObject({
    status: "ENQUEUED",
    prefixDelete: { deletedObjects: 0, isBucketClear: true },
  });
  expect(job.endTime).toBeUndefined();
  // The first job can finish within seconds, so the others start together.
  const more = await Promise.all(
    Array.from({ length: 10 }, () => start(name, emptyJob("k/"))),
  );
  expect(more.map(({ status }) => status)).toEqual(Array(10).fill("ENQUEUED"));
  const active = (await listJobs(name)).jobs.filter((j) =>
    ["ENQUEUED", "RUNNING"].includes(j.status),
  );
  expect(active).toHaveLength(11);
  await putObject(name, "during");
  expect((await refusal(bucketCall("DELETE", name))).code).toBe("10008");

  expect(await finished(name, job.id)).toMatchObject({
    status: "COMPLETED",
    prefixDelete: { deletedObjects: 1500 },
  });
  expect(await keys(name)).toEqual(["during"]);

  // The other jobs are still waiting when the emptied bucket is deleted.
  await deleteObjects(name, ["during"]);
  expect((await listJobs(name)).jobs.some((j) => j.status === "ENQUEUED")).toBe(
    true,
  );
  await bucketCall("DELETE", name);
});
