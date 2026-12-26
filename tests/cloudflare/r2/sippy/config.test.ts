import { afterAll, beforeAll, expect, test } from "vitest";
import {
  bucketCall,
  bucketName,
  failure,
  makeBucket,
  removeBuckets,
  settle,
} from "../helpers.ts";
import { makeSource, readSippy, region, sippy } from "./setup.ts";

let source: Awaited<ReturnType<typeof makeSource>>;

beforeAll(async () => {
  source = await makeSource({ "a.txt": "hello" });
}, 180_000);
afterAll(async () => {
  await removeBuckets();
  await source?.remove();
}, 120_000);

const off = { enabled: false };
const enabledBucket = async () => {
  const bucket = await makeBucket("sippy");
  await sippy("PUT", bucket, source.config);
  return bucket;
};
const awsRead = (bucket: string) => ({
  enabled: true,
  source: { provider: "aws", bucket: source.name, region },
  destination: {
    provider: "r2",
    account: process.env.CLOUDFLARE_ACCOUNT_ID,
    bucket,
    accessKeyId: source.config.destination.accessKeyId,
  },
});

test("Sippy is off on a new bucket, and disabling it succeeds any number of times", async () => {
  const bucket = await makeBucket("sippy");
  expect(await readSippy(bucket)).toEqual(off);
  expect((await sippy("DELETE", bucket)).result).toEqual(off);
  await sippy("PUT", bucket, source.config);
  expect((await sippy("DELETE", bucket)).result).toEqual(off);
  expect(await readSippy(bucket)).toEqual(off);
  expect((await sippy("DELETE", bucket)).result).toEqual(off);
});

test("enabling returns the configuration without secrets and without the source access key", async () => {
  const bucket = await makeBucket("sippy");
  const enabled = await sippy("PUT", bucket, source.config);
  expect(enabled.result).toEqual(awsRead(bucket));
  expect(await readSippy(bucket)).toEqual(awsRead(bucket));
  const again = await sippy("PUT", bucket, source.config);
  expect(again.result).toEqual(awsRead(bucket));
  expect(await readSippy(bucket)).toEqual(awsRead(bucket));
});

test("an S3-compatible source is returned with its URL only, and a second configuration replaces the first", async () => {
  const bucket = await enabledBucket();
  const bucketUrl = `https://s3.${region}.amazonaws.com/${source.name}`;
  const { accessKeyId, secretAccessKey } = source.config.source;
  await sippy("PUT", bucket, {
    destination: source.config.destination,
    source: { provider: "s3", bucketUrl, accessKeyId, secretAccessKey },
  });
  expect((await readSippy(bucket)).source).toEqual({
    provider: "s3",
    bucketUrl,
  });
  await sippy("PUT", bucket, source.config);
  expect(await readSippy(bucket)).toEqual(awsRead(bucket));
});

test("enabling needs every property of the source and the destination", async () => {
  const bucket = await makeBucket("sippy");
  const { source: from, destination } = source.config;
  const without = (object: object, key: string) =>
    Object.fromEntries(Object.entries(object).filter(([name]) => name !== key));
  const bodies: [string, unknown][] = [
    ["body", {}],
    ["source", { destination }],
    ["destination", { source: from }],
    ...Object.keys(from).map((key): [string, unknown] => [
      `source.${key}`,
      { destination, source: without(from, key) },
    ]),
    ...Object.keys(destination).map((key): [string, unknown] => [
      `destination.${key}`,
      { source: from, destination: without(destination, key) },
    ]),
  ];
  for (const [omitted, body] of bodies) {
    expect(await failure(sippy("PUT", bucket, body)), omitted).toMatchObject({
      status: 400,
      code: "10040",
    });
  }
  expect(await readSippy(bucket)).toEqual(off);
});

// Made-up sources that pass validation, so that they fail at the credential
// check.
const fake = { accessKeyId: "a".repeat(20), secretAccessKey: "b".repeat(40) };
const azure = {
  provider: "azure",
  accountName: "bpnoaccount",
  container: "container",
};
const accountKey = Buffer.alloc(64, "k").toString("base64");
const sasToken = `sv=2022-11-02&sp=rl&se=2030-01-01&sig=${"s".repeat(43)}%3D`;

test("an S3-compatible, GCS or Azure source needs each of its properties", async () => {
  const bucket = await makeBucket("sippy");
  const { destination } = source.config;
  const put = (from: object) =>
    failure(sippy("PUT", bucket, { destination, source: from }));
  const sources = [
    {
      provider: "s3",
      bucketUrl: `https://s3.${region}.amazonaws.com/bp-no-bucket`,
      ...fake,
    },
    {
      provider: "gcs",
      bucket: "bp-no-bucket",
      clientEmail: "a@b.iam.gserviceaccount.com",
      privateKey:
        "-----BEGIN PRIVATE KEY-----\nMIIB\n-----END PRIVATE KEY-----\n",
    },
    { ...azure, accountKey },
    { ...azure, sasToken },
  ];
  for (const from of sources) {
    expect(await put(from), from.provider).toMatchObject({ code: "10063" });
    for (const omitted of Object.keys(from)) {
      const rest = Object.fromEntries(
        Object.entries(from).filter(([name]) => name !== omitted),
      );
      expect(await put(rest), `${from.provider} ${omitted}`).toMatchObject({
        code: "10040",
      });
    }
  }
  expect(await readSippy(bucket)).toEqual(off);
});

test("a refused configuration leaves Sippy as it was", async () => {
  const bucket = await makeBucket("sippy");
  const enabled = await enabledBucket();
  const { source: from, destination } = source.config;
  const refused: [string, unknown, string, string][] = [
    [
      "source secret",
      { destination, source: { ...from, secretAccessKey: "x".repeat(40) } },
      "10063",
      "Invalid upstream credentials",
    ],
    [
      "source bucket",
      { destination, source: { ...from, bucket: `${source.name}-absent` } },
      "10063",
      "Invalid upstream credentials",
    ],
    [
      "destination secret",
      {
        source: from,
        destination: { ...destination, secretAccessKey: "0".repeat(64) },
      },
      "10063",
      "Invalid R2 credentials",
    ],
    [
      "destination key ID",
      {
        source: from,
        destination: { ...destination, accessKeyId: "0".repeat(32) },
      },
      "10063",
      "Invalid R2 credentials",
    ],
    [
      "R2 URL",
      {
        destination,
        source: {
          provider: "s3",
          bucketUrl: "https://x.r2.cloudflarestorage.com/b",
          accessKeyId: from.accessKeyId,
          secretAccessKey: from.secretAccessKey,
        },
      },
      "10040",
      "The JSON you provided was not well formed.",
    ],
    [
      "both Azure credentials",
      {
        destination,
        source: { ...azure, accountKey, sasToken },
      },
      "10040",
      "The JSON you provided was not well formed.",
    ],
    [
      "provider",
      { destination, source: { ...from, provider: "nope" } },
      "10040",
      "The JSON you provided was not well formed.",
    ],
  ];
  for (const [label, body, code, message] of refused) {
    for (const target of [bucket, enabled]) {
      expect(await failure(sippy("PUT", target, body)), label).toMatchObject({
        status: 400,
        code,
        message,
      });
    }
  }
  expect(await readSippy(bucket)).toEqual(off);
  expect(await readSippy(enabled)).toEqual(awsRead(enabled));
  // The R2 URL request is accepted with an AWS URL in its place.
  const { accessKeyId, secretAccessKey } = from;
  const bucketUrl = `https://s3.${region}.amazonaws.com/${source.name}`;
  await sippy("PUT", bucket, {
    destination,
    source: { provider: "s3", bucketUrl, accessKeyId, secretAccessKey },
  });
});

test("a missing bucket, and an eu bucket without the eu header, are not found", async () => {
  const missing = { status: 404, code: "10006" };
  const absent = bucketName("sippy-absent");
  const eu = await makeBucket("sippy-eu", "eu");
  for (const bucket of [absent, eu]) {
    for (const call of [
      () => sippy("GET", bucket),
      () => sippy("PUT", bucket, source.config),
      () => sippy("DELETE", bucket),
    ]) {
      expect(await failure(call())).toMatchObject(missing);
    }
    // With a made-up source, the credentials are refused first.
    const from = { ...source.config.source, ...fake };
    const body = { ...source.config, source: from };
    expect(await failure(sippy("PUT", bucket, body))).toMatchObject({
      status: 400,
      code: "10063",
    });
  }
  expect((await sippy("GET", eu, undefined, "eu")).result).toEqual(off);
});

test(
  "Sippy is off on a bucket recreated under the name of a deleted bucket that had it",
  { timeout: 240_000 },
  async () => {
    const bucket = await enabledBucket();
    await bucketCall("DELETE", bucket);
    expect(await failure(readSippy(bucket))).toMatchObject({ code: "10006" });
    await expect
      .poll(async () => (await settle(bucketCall("PUT", bucket))).ok, {
        timeout: 150_000,
        interval: 5_000,
      })
      .toBe(true);
    expect(await readSippy(bucket)).toEqual(off);
  },
);
