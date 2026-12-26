import {
  AbortMultipartUploadCommand,
  CompleteMultipartUploadCommand,
  CopyObjectCommand,
  CreateMultipartUploadCommand,
  GetObjectCommand,
  PutObjectCommand,
  UploadPartCommand,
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
import { s3Client } from "../rules-helpers.ts";

describe("writes in progress and conditional writes under a lock rule", () => {
  let name: string | undefined;
  let abort: (() => Promise<unknown>) | undefined;
  afterAll(async () => {
    if (name) {
      await settle(bucketCall("DELETE", name, "/lock"));
      if (abort) await abort().catch(() => {});
      await deleteObjects(name, ["a", "b"]);
    }
    await removeBuckets();
  });

  test("a lock blocks a conditional write and an earlier upload, which survives", async () => {
    const s3 = await s3Client();
    name = await makeBucket("lock-upload");
    await putObject(name, "a");
    const target = { Bucket: name, Key: "a" };
    const { UploadId } = await s3.send(
      new CreateMultipartUploadCommand(target),
    );
    abort = () =>
      s3.send(new AbortMultipartUploadCommand({ ...target, UploadId }));
    const part = await s3.send(
      new UploadPartCommand({
        ...target,
        UploadId,
        PartNumber: 1,
        Body: "new",
      }),
    );
    const complete = () =>
      s3.send(
        new CompleteMultipartUploadCommand({
          ...target,
          UploadId,
          MultipartUpload: { Parts: [{ PartNumber: 1, ETag: part.ETag }] },
        }),
      );
    const content = async () =>
      (await s3.send(new GetObjectCommand(target))).Body!.transformToString();
    await bucketCall("PUT", name, "/lock", {
      body: {
        rules: [
          {
            id: "hold",
            enabled: true,
            condition: { type: "Indefinite" },
          },
        ],
      },
    });
    const locked = {
      name: "ObjectLockedByBucketPolicy",
      $metadata: { httpStatusCode: 409 },
    };
    await expect(
      s3.send(
        new PutObjectCommand({ ...target, Body: "new", IfNoneMatch: "*" }),
      ),
    ).rejects.toMatchObject(locked);
    await expect(complete()).rejects.toMatchObject(locked);
    expect(await content()).toBe("x");
    await bucketCall("DELETE", name, "/lock");
    await complete();
    expect(await content()).toBe("new");
  });

  test("a copy checks its source conditions before the lock, except onto itself", async () => {
    const s3 = await s3Client();
    const bucket = (name ??= await makeBucket("lock-copy"));
    await putObject(bucket, "a");
    await putObject(bucket, "b");
    await bucketCall("PUT", bucket, "/lock", {
      body: {
        rules: [
          { id: "hold", enabled: true, condition: { type: "Indefinite" } },
        ],
      },
    });
    const copy = (from: string, ifMatch?: string) =>
      s3.send(
        new CopyObjectCommand({
          Bucket: bucket,
          Key: "a",
          CopySource: `${bucket}/${from}`,
          CopySourceIfMatch: ifMatch,
          MetadataDirective: "REPLACE",
        }),
      );
    const locked = { name: "ObjectLockedByBucketPolicy" };
    await expect(copy("b")).rejects.toMatchObject(locked);
    await expect(copy("b", '"other"')).rejects.toMatchObject({
      $metadata: { httpStatusCode: 412 },
    });
    await expect(copy("a", '"other"')).rejects.toMatchObject(locked);
  });
});
