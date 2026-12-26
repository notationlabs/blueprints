import { afterAll, expect, test } from "vitest";
import {
  bucketCall,
  deleteObjects,
  putObject,
  removeBuckets,
} from "../helpers.ts";
import { make, post, refusal, wait } from "../bucket/support.ts";
import {
  emptyJob,
  finished,
  getJob,
  keys,
  listJobs,
  start,
  startRefused,
} from "./support.ts";

const objects: [string, string[]][] = [];
afterAll(async () => {
  for (const [name, k] of objects) await deleteObjects(name, k);
  await removeBuckets();
});

async function fill(label: string, names: string[]) {
  const name = await make(label);
  objects.push([name, names]);
  for (const key of names) await putObject(name, key);
  return name;
}

const malformed = {
  status: 400,
  code: "10040",
  message: "The JSON you provided was not well formed.",
};
const notFound = (message: string) => ({
  status: 400,
  code: "10078",
  message: `Invalid Bucket Job Configuration: ${message}`,
});

test("a prefixDelete job removes only the keys under a prefix that ends in a slash, and another prefix is refused", async () => {
  const name = await fill("prefix", ["a/1", "a/2", "ab", "c"]);
  expect(await startRefused(name, emptyJob("a"))).toEqual({
    status: 400,
    code: "10029",
    message: 'prefix must end with "/" or be empty',
  });
  expect(await keys(name)).toHaveLength(4);
  const job = await start(name, emptyJob("a/"));
  const done = await finished(name, job.id);
  expect(done).toMatchObject({
    jobType: "prefixDelete",
    status: "COMPLETED",
    prefixDelete: { prefix: "a/", deletedObjects: 2, isBucketClear: false },
  });
  expect(Date.parse(done.endTime!)).toBeGreaterThanOrEqual(
    Date.parse(done.startTime),
  );
  expect(await keys(name)).toEqual(["ab", "c"]);
});

test("a small job with an empty prefix is COMPLETED in the POST answer, empties the bucket and lets it be deleted", async () => {
  const name = await fill("empty", ["a/1", "c"]);
  const job = await start(name, emptyJob());
  expect(job).toMatchObject({
    status: "COMPLETED",
    prefixDelete: { prefix: "", deletedObjects: 2, isBucketClear: true },
  });
  expect(await getJob(name, job.id)).toEqual(job);
  expect(await keys(name)).toEqual([]);
  await bucketCall("DELETE", name);
});

test("a repeated POST makes a second job, the list filters and pages the jobs, and status needs jobType", async () => {
  const name = await make("list");
  expect(await listJobs(name)).toEqual({ jobs: [] });
  const first = await start(name, emptyJob("a/"));
  const second = await start(name, emptyJob("a/"));
  expect(second.id).not.toBe(first.id);
  const ids = async (query = {}) =>
    (await listJobs(name, query)).jobs.map((j) => j.id);
  expect(await ids()).toEqual([first.id, second.id]);
  expect(await ids({ jobType: "prefixDelete", status: "COMPLETED" })).toEqual([
    first.id,
    second.id,
  ]);
  expect(await ids({ jobType: "storageClassMigration" })).toEqual([]);
  expect(await ids({ maxKeys: 0 })).toEqual([]);
  expect(await ids({ maxKeys: 1001 })).toEqual([first.id, second.id]);
  const page = await listJobs(name, { maxKeys: 1 });
  expect(page.jobs.map((j) => j.id)).toEqual([first.id]);
  expect(
    await ids({ maxKeys: 1, continuationToken: page.nextContinuationToken! }),
  ).toEqual([second.id]);
  const refused = (query: Record<string, string>) =>
    refusal(listJobs(name, query));
  expect(await refused({ status: "COMPLETED" })).toEqual({
    status: 400,
    code: "10029",
    message:
      "'jobType' query parameter is required when specifying 'status' parameter",
  });
  expect(await refused({ jobType: "prefixDelete", status: "DONE" })).toEqual({
    status: 400,
    code: "10029",
    message: "Invalid 'status' parameter provided: 'DONE'",
  });
  expect(await refused({ jobType: "x" })).toEqual({
    status: 400,
    code: "10029",
    message: "Invalid 'jobType' parameter provided: 'x'",
  });
  expect(await refused({ continuationToken: "zzz" })).toEqual({
    status: 400,
    code: "10023",
    message: "Continuation token is not valid.",
  });
});

test("a POST with a missing or unknown jobType, no prefix, no body or an unknown property is refused with 400 10040 and makes no job", async () => {
  const name = await make("bad");
  for (const body of [
    undefined,
    { prefix: "a/" },
    { jobType: "copy", prefix: "a/" },
    { jobType: "prefixDelete" },
    { ...emptyJob("a/"), other: 1 },
  ]) {
    expect(await startRefused(name, body), JSON.stringify(body)).toEqual(
      malformed,
    );
  }
  expect(await listJobs(name)).toEqual({ jobs: [] });
});

test("an unknown, malformed or other bucket's job id is refused with 400 10078, and a recreated bucket has no jobs", async () => {
  const name = await make("scope");
  const other = await make("scope");
  const job = await start(name, emptyJob("a/"));
  const unknown = "00000000-0000-0000-0000-000000000000";
  expect(await refusal(getJob(name, unknown))).toEqual(
    notFound(`Job not found with id '${unknown}'`),
  );
  expect(await refusal(getJob(name, "nope"))).toEqual(
    notFound("Invalid job id 'nope'"),
  );
  expect(await refusal(getJob(other, job.id))).toEqual(
    notFound(`Job not found with id '${job.id}'`),
  );
  await bucketCall("DELETE", name);
  await wait(65);
  await post({ name });
  expect(await refusal(getJob(name, job.id))).toEqual(
    notFound(`Job not found with id '${job.id}'`),
  );
  expect(await listJobs(name)).toEqual({ jobs: [] });
});
