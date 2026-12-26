import {
  AbortMultipartUploadCommand,
  CreateMultipartUploadCommand,
  UploadPartCommand,
} from "@aws-sdk/client-s3";
import { afterAll, expect, test } from "vitest";
import {
  accountId,
  bucketCall,
  deleteObjects,
  putObject,
  removeBuckets,
  track,
} from "../helpers.ts";
import { s3 } from "./s3.ts";
import { make, post, read, refusal, wait } from "./support.ts";

afterAll(removeBuckets);

const notEmpty = (name: string) => ({
  status: 409,
  code: "10008",
  message: `The bucket you tried to delete (${name}) is not empty (account ${accountId}).`,
});

test("a DELETE of a bucket with an object is refused with 409 10008 and keeps the bucket", async () => {
  const name = await make("full");
  await putObject(name, "a");
  try {
    expect(await refusal(bucketCall("DELETE", name))).toEqual(notEmpty(name));
    expect((await read(name)).name).toBe(name);
  } finally {
    await deleteObjects(name, ["a"]);
  }
});

test("a DELETE of a bucket with only an incomplete multipart upload is refused with 409 10008", async () => {
  const name = await make("multipart");
  const client = await s3();
  const upload = { Bucket: name, Key: "big" };
  const { UploadId } = await client.send(
    new CreateMultipartUploadCommand(upload),
  );
  try {
    await client.send(
      new UploadPartCommand({ ...upload, UploadId, PartNumber: 1, Body: "x" }),
    );
    expect(await refusal(bucketCall("DELETE", name))).toEqual(notEmpty(name));
  } finally {
    await client.send(new AbortMultipartUploadCommand({ ...upload, UploadId }));
  }
});

test("a deleted name is blocked for 60 seconds with 409 10073, per jurisdiction, and then can be created again", async () => {
  const name = await make("reuse");
  await bucketCall("DELETE", name);
  const blocked = await refusal(post({ name }));
  expect(blocked).toMatchObject({ status: 409, code: "10073" });
  const times =
    /^Bucket was deleted at (\S+); same-name recreation is blocked until (\S+)$/.exec(
      blocked.message,
    )!;
  const [deletedAt, until] = [Date.parse(times[1]), Date.parse(times[2])];
  expect(until - deletedAt).toBe(60_000);
  expect((await refusal(bucketCall("PUT", name))).code).toBe("10073");
  expect((await refusal(bucketCall("GET", name))).code).toBe("10006");

  // The other jurisdiction takes the name at once.
  track(name, "eu");
  await post({ name }, "eu");
  await bucketCall("DELETE", name, "", {
    header: { "cf-r2-jurisdiction": "eu" },
  });
  expect((await refusal(post({ name }, "eu"))).code).toBe("10073");

  await wait(65);
  await post({ name });
  expect((await read(name)).name).toBe(name);
});
