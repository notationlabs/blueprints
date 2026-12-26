import { bucketCall } from "../helpers.ts";
import { refusal, wait } from "../bucket/support.ts";

export interface Job {
  id: string;
  jobType: string;
  status: string;
  startTime: string;
  endTime?: string;
  prefixDelete?: {
    prefix: string;
    deletedObjects: number;
    isBucketClear: boolean;
  };
  storageClassMigration?: Record<string, string | number>;
}

export async function start(
  name: string,
  body: unknown,
  header: Record<string, string> = {},
) {
  const answer = await bucketCall("POST", name, "/jobs", { body, header });
  return answer.result as Job;
}

export const emptyJob = (prefix = "") => ({ jobType: "prefixDelete", prefix });

export async function getJob(name: string, job_id: string) {
  const answer = await bucketCall("GET", name, "/jobs/{job_id}", {
    path: { job_id },
  });
  return answer.result as Job;
}

export async function listJobs(
  name: string,
  query: Record<string, string | number> = {},
) {
  const answer = await bucketCall("GET", name, "/jobs", { query });
  return answer.result as { jobs: Job[]; nextContinuationToken?: string };
}

export async function finished(name: string, job_id: string) {
  for (let i = 0; i < 120; i++) {
    const job = await getJob(name, job_id);
    if (!["ENQUEUED", "RUNNING"].includes(job.status)) return job;
    await wait(3);
  }
  throw new Error(`job ${job_id} didn't finish`);
}

export async function keys(name: string) {
  const answer = await bucketCall("GET", name, "/objects", {
    query: { per_page: 1000 },
  });
  return (answer.result as { key: string }[]).map((object) => object.key);
}

export const startRefused = (
  name: string,
  body: unknown,
  header?: Record<string, string>,
) => refusal(start(name, body, header));
