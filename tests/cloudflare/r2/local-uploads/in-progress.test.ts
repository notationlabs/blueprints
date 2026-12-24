import {
  AbortMultipartUploadCommand,
  CompleteMultipartUploadCommand,
  CreateMultipartUploadCommand,
  GetObjectCommand,
  UploadPartCommand,
} from "@aws-sdk/client-s3";
import { afterAll, expect, test } from "vitest";
import {
  bucketCall,
  deleteObjects,
  makeBucket,
  removeBuckets,
} from "../helpers.ts";
import { s3Client } from "../rules-helpers.ts";

let name: string | undefined;
const aborts: (() => Promise<unknown>)[] = [];
afterAll(async () => {
  for (const abort of aborts) await abort().catch(() => {});
  if (name) await deleteObjects(name, ["on", "off"]);
  await removeBuckets();
});

test("multipart uploads in progress complete after the setting changes", async () => {
  const s3 = await s3Client();
  name = await makeBucket("lu-progress");
  for (const [key, enabled] of [
    ["on", true],
    ["off", false],
  ] as const) {
    const target = { Bucket: name, Key: key };
    const { UploadId } = await s3.send(
      new CreateMultipartUploadCommand(target),
    );
    aborts.push(() =>
      s3.send(new AbortMultipartUploadCommand({ ...target, UploadId })),
    );
    const part = await s3.send(
      new UploadPartCommand({ ...target, UploadId, PartNumber: 1, Body: key }),
    );
    await bucketCall("PUT", name, "/local-uploads", { body: { enabled } });
    await s3.send(
      new CompleteMultipartUploadCommand({
        ...target,
        UploadId,
        MultipartUpload: { Parts: [{ PartNumber: 1, ETag: part.ETag }] },
      }),
    );
    const object = await s3.send(new GetObjectCommand(target));
    expect(await object.Body!.transformToString()).toBe(key);
  }
});
