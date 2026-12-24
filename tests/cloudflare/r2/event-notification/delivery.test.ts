import {
  AbortMultipartUploadCommand,
  CompleteMultipartUploadCommand,
  CopyObjectCommand,
  CreateMultipartUploadCommand,
  DeleteObjectCommand,
  PutObjectCommand,
  S3Client,
  UploadPartCommand,
} from "@aws-sdk/client-s3";
import { afterAll, expect, test } from "vitest";
import { accountId, deleteObjects, settle } from "../helpers.ts";
import { r2Credentials } from "../sippy/setup.ts";
import {
  add,
  cleanUp,
  makeNotifyBucket,
  makeQueue,
  queueCall,
} from "./setup.ts";

let bucket: string;
const keys = new Set<string>();
let abort: (() => Promise<unknown>) | undefined;
afterAll(async () => {
  if (abort) await abort().catch(() => {});
  if (bucket) await settle(deleteObjects(bucket, [...keys]));
  await cleanUp();
}, 120_000);

const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms));

interface Message {
  action: string;
  bucket: string;
  object: { key: string; size?: number; eTag?: string };
  copySource?: { bucket: string; object: string };
}

test(
  "uploads, overwrites, copies, multipart completions and deletes each send their own message",
  { timeout: 420_000 },
  async () => {
    bucket = await makeNotifyBucket();
    const queue = await makeQueue();
    await queueCall("POST", queue, "/consumers", { type: "http_pull" });
    await add(bucket, queue, [
      {
        actions: [
          "PutObject",
          "CopyObject",
          "CompleteMultipartUpload",
          "DeleteObject",
        ],
      },
    ]);
    const s3 = new S3Client({
      region: "auto",
      endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
      credentials: await r2Credentials(),
    });
    const received: Message[] = [];
    const pull = async () => {
      const { messages = [] } = (
        await queueCall<{
          messages?: { body: string; lease_id: string }[];
        }>("POST", queue, "/messages/pull", { batch_size: 100 })
      ).result;
      if (messages.length > 0) {
        await queueCall("POST", queue, "/messages/ack", {
          acks: messages.map(({ lease_id }) => ({ lease_id })),
        });
      }
      for (const { body } of messages) {
        const text = body.startsWith("{")
          ? body
          : Buffer.from(body, "base64").toString();
        received.push(JSON.parse(text) as Message);
      }
      return received;
    };
    const put = async (Key: string) => {
      keys.add(Key);
      await s3.send(new PutObjectCommand({ Bucket: bucket, Key, Body: "x" }));
    };

    // A new rule takes some time to apply.
    let count = 0;
    await expect
      .poll(
        async () => {
          await put(`warm-${count++}`);
          await sleep(3_000);
          return (await pull()).length;
        },
        { timeout: 180_000, interval: 3_000 },
      )
      .toBeGreaterThan(0);

    await put("one");
    await put("one");
    keys.add("copy");
    await s3.send(
      new CopyObjectCommand({
        Bucket: bucket,
        Key: "copy",
        CopySource: `${bucket}/one`,
      }),
    );
    keys.add("parts");
    const upload = { Bucket: bucket, Key: "parts" };
    const { UploadId } = await s3.send(
      new CreateMultipartUploadCommand(upload),
    );
    abort = () =>
      s3.send(new AbortMultipartUploadCommand({ ...upload, UploadId }));
    const { ETag } = await s3.send(
      new UploadPartCommand({ ...upload, UploadId, PartNumber: 1, Body: "x" }),
    );
    await s3.send(
      new CompleteMultipartUploadCommand({
        ...upload,
        UploadId,
        MultipartUpload: { Parts: [{ ETag, PartNumber: 1 }] },
      }),
    );
    await s3.send(new DeleteObjectCommand({ Bucket: bucket, Key: "one" }));

    const events = async () =>
      (await pull())
        .filter(({ object }) => !object.key.startsWith("warm-"))
        .map(({ action, object }) => `${action} ${object.key}`)
        .sort();
    await expect
      .poll(events, { timeout: 90_000, interval: 3_000 })
      .toEqual(
        [
          "CompleteMultipartUpload parts",
          "CopyObject copy",
          "DeleteObject one",
          "PutObject one",
          "PutObject one",
        ].sort(),
      );
    const of = (action: string) =>
      received.find((message) => message.action === action)!;
    expect(of("CopyObject").copySource).toEqual({ bucket, object: "one" });
    expect(of("DeleteObject").object).toEqual({ key: "one" });
    expect(of("CompleteMultipartUpload").object).toMatchObject({
      size: 1,
      eTag: expect.any(String),
    });
  },
);
