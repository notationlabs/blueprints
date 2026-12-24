import {
  AbortMultipartUploadCommand,
  CreateMultipartUploadCommand,
  ListMultipartUploadsCommand,
  ListPartsCommand,
  UploadPartCommand,
} from "@aws-sdk/client-s3";
import { afterAll, expect, test } from "vitest";
import {
  bucketCall,
  deleteObjects,
  putObject,
  removeBuckets,
} from "../helpers.ts";
import { s3 } from "../bucket/s3.ts";
import { make } from "../bucket/support.ts";
import { emptyJob, start } from "./support.ts";

afterAll(removeBuckets);

test("a job that is COMPLETED in the POST answer aborts the incomplete multipart uploads under its prefix", async () => {
  const client = await s3();
  for (const prefix of ["", "d/"]) {
    const name = await make("multipart");
    const upload = { Bucket: name, Key: "d/big" };
    const uploads = async () =>
      (await client.send(new ListMultipartUploadsCommand({ Bucket: name })))
        .Uploads ?? [];
    const { UploadId } = await client.send(
      new CreateMultipartUploadCommand(upload),
    );
    try {
      await putObject(name, "d/x");
      await client.send(
        new UploadPartCommand({
          ...upload,
          UploadId,
          PartNumber: 1,
          Body: "x",
        }),
      );
      expect(await uploads()).toHaveLength(1);
      expect((await start(name, emptyJob(prefix))).status).toBe("COMPLETED");
      expect(await uploads()).toEqual([]);
      await expect(
        client.send(new ListPartsCommand({ ...upload, UploadId })),
      ).rejects.toThrow("The specified multipart upload does not exist.");
      await bucketCall("DELETE", name);
    } finally {
      // A job that leaves the upload or the object would leave the bucket too.
      await client
        .send(new AbortMultipartUploadCommand({ ...upload, UploadId }))
        .catch((error: Error) => {
          if (!["NoSuchUpload", "NoSuchBucket"].includes(error.name)) {
            throw error;
          }
        });
      await deleteObjects(name, ["d/x"]);
    }
  }
});
