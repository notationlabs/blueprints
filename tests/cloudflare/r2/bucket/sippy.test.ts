import { setTimeout as sleep } from "node:timers/promises";
import { test, expect, beforeAll, afterAll } from "vitest";
import type { ErrorEntry } from "@notation/blueprints-core";
import { findErrorEntry } from "@notation/blueprints-core/internal";
import {
  call,
  CloudflareError,
  CloudflareInvalidInputError,
  CloudflareNotFoundError,
} from "../../../../blueprints/cloudflare/transport.ts";
import type { PutSippyInput } from "../../../../blueprints/cloudflare/r2.ts";
import type { BucketJurisdiction } from "../../../../blueprints/cloudflare/r2/bucket.ts";
import { accountId, bucketName, ok, r2, removeBucket, settle } from "./helpers";
import {
  addCleanup,
  cleanUp,
  createR2Credentials,
  createS3Source,
  getObjectText,
  putSourceObject,
  r2S3Client,
  type R2Credentials,
  type S3Source,
} from "./sippy-fixtures";

const name = bucketName("sippy");
const other = bucketName("sippy-other");
// The eu bucket has the same name as the default-jurisdiction bucket, so that
// the tests can show that a token for one doesn't work for the other.
const eu = name;
const EU: BucketJurisdiction = "eu";

let source: S3Source;
let source2: S3Source;
let r2Main: R2Credentials;
let r2Other: R2Credentials;
let r2Eu: R2Credentials;

beforeAll(async () => {
  await r2.createBucket({ account_id: accountId, name });
  addCleanup(() => removeBucket(name));
  await r2.createBucket({ account_id: accountId, name: other });
  addCleanup(() => removeBucket(other));
  await r2.createBucket({
    account_id: accountId,
    name: eu,
    "cf-r2-jurisdiction": "eu",
  });
  addCleanup(() => removeBucket(eu, "eu"));

  source = await createS3Source();
  source2 = await createS3Source();
  r2Main = await createR2Credentials(name);
  r2Other = await createR2Credentials(other);
  r2Eu = await createR2Credentials(eu, "eu");
});

afterAll(async () => {
  await cleanUp();
});

const awsSource = (s: S3Source = source) => ({
  provider: "aws" as const,
  bucket: s.bucket,
  region: s.region,
  accessKeyId: s.accessKeyId,
  secretAccessKey: s.secretAccessKey,
});

const s3Source = (bucketUrl: string) => ({
  provider: "s3" as const,
  bucketUrl,
  accessKeyId: source.accessKeyId,
  secretAccessKey: source.secretAccessKey,
});

// These accounts don't exist. The shape is valid, so the provider gets as far
// as checking the credentials.
const gcsSource = {
  provider: "gcs" as const,
  bucket: "bp-sippy-no-such-bucket",
  clientEmail: "bp-sippy@bp-sippy.iam.gserviceaccount.com",
  privateKey: "-----BEGIN PRIVATE KEY-----\nAAAA\n-----END PRIVATE KEY-----\n",
};
const azureSource = {
  provider: "azure" as const,
  accountName: "bpsippynosuchaccount",
  container: "bp-sippy",
  accountKey: Buffer.from("x".repeat(64)).toString("base64"),
};

const r2Destination = (c: R2Credentials = r2Main) => ({
  provider: "r2" as const,
  accessKeyId: c.accessKeyId,
  secretAccessKey: c.secretAccessKey,
});

// The result of a success, or the entry below that the call's error matched,
// so that one expected value can describe either. An error that matched none
// of them, or isn't of its entry's class, is returned as it is.
async function answer(promise: Promise<unknown>) {
  const settled = await settle(promise);
  if (settled.ok) return settled.body;
  const { error } = settled;
  const entry = findErrorEntry(
    entries.map(([entry]) => entry as ErrorEntry),
    error,
  );
  const Class = entries.find(([e]) => e === entry)?.[1];
  return entry && error.constructor === Class ? entry : error;
}

const bucketOf = (bucket: string, jurisdiction?: BucketJurisdiction) => ({
  account_id: accountId,
  bucket_name: bucket,
  "cf-r2-jurisdiction": jurisdiction,
});

const enable = (
  request: Pick<PutSippyInput, "source" | "destination">,
  bucket = name,
  jurisdiction?: BucketJurisdiction,
) => answer(r2.putSippy({ ...bucketOf(bucket, jurisdiction), ...request }));

// Sends a source and destination that the types refuse. The client sends them
// as they are given.
const put = (body: object, bucket = name) =>
  answer(r2.putSippy({ ...bucketOf(bucket), ...body } as never));

const get = (bucket = name, jurisdiction?: BucketJurisdiction) =>
  answer(r2.getSippy(bucketOf(bucket, jurisdiction)));

const del = (bucket = name, jurisdiction?: BucketJurisdiction) =>
  answer(r2.deleteSippy(bucketOf(bucket, jurisdiction)));

const listObjects = async (bucket: string) =>
  (
    await call("GET /accounts/{account_id}/r2/buckets/{bucket_name}/objects", {
      path: { account_id: accountId, bucket_name: bucket },
    })
  ).result as { key: string }[];

const off = { enabled: false };

const notWellFormed = {
  kind: "invalid input",
  code: "10040",
  status: 400,
  message: "The JSON you provided was not well formed.",
};
const badUpstream = {
  kind: "invalid input",
  code: "10063",
  status: 400,
  message: "Invalid upstream credentials",
  callMayHaveApplied: false,
};
const badR2 = {
  kind: "invalid input",
  code: "10063",
  status: 400,
  message: "Invalid R2 credentials",
  callMayHaveApplied: false,
};
const noSuchBucket = {
  kind: "not found",
  code: "10006",
  status: 404,
  message: "The specified bucket does not exist.",
};

// The entries that the calls fail with, and the class of each one's kind.
const entries: [Omit<ErrorEntry, "kind">, typeof CloudflareError][] = [
  [notWellFormed, CloudflareInvalidInputError],
  [badUpstream, CloudflareInvalidInputError],
  [badR2, CloudflareInvalidInputError],
  [noSuchBucket, CloudflareNotFoundError],
];

const enabledWith = (
  src: Record<string, string>,
  bucket = name,
  credentials: R2Credentials = r2Main,
) => ({
  enabled: true,
  source: src,
  destination: {
    provider: "r2",
    account: accountId,
    bucket,
    accessKeyId: credentials.accessKeyId,
  },
});

function without<T extends Record<string, unknown>>(value: T, key: string) {
  const copy: Record<string, unknown> = { ...value };
  delete copy[key];
  return copy;
}

async function waitForObject(bucket: string, key: string): Promise<void> {
  for (let attempt = 0; ; attempt++) {
    const keys = (await listObjects(bucket)).map((o) => o.key);
    if (keys.includes(key)) return;
    expect(attempt).toBeLessThan(15);
    await sleep(2000);
  }
}

test("a new bucket has Sippy off, and DELETE succeeds when Sippy is off", async () => {
  expect(await get()).toEqual(off);
  expect(await del()).toEqual(off);
  expect(await get()).toEqual(off);
});

test("PUT with an AWS source turns Sippy on, and a GET of an object that R2 lacks copies it from S3", async () => {
  await putSourceObject(source.bucket, "copied.txt", "from s3");

  const expected = enabledWith({
    provider: "aws",
    region: source.region,
    bucket: source.bucket,
  });
  // The response and the next GET return the setting without the source's
  // credentials and without the destination's secret.
  expect(
    await enable({ source: awsSource(), destination: r2Destination() }),
  ).toEqual(expected);
  expect(await get()).toEqual(expected);

  expect(await listObjects(name)).toEqual([]);

  expect(await getObjectText(r2S3Client(r2Main), name, "copied.txt")).toBe(
    "from s3",
  );
  await waitForObject(name, "copied.txt");

  // The same request again succeeds and changes nothing.
  expect(
    await enable({ source: awsSource(), destination: r2Destination() }),
  ).toEqual(expected);
});

test("PUT replaces the source, and DELETE turns Sippy off so that R2 no longer fetches missing objects", async () => {
  expect(
    await enable({ source: awsSource(), destination: r2Destination() }),
  ).toEqual(expect.objectContaining({ enabled: true }));

  const replaced = enabledWith({
    provider: "aws",
    region: source2.region,
    bucket: source2.bucket,
  });
  expect(
    await enable({ source: awsSource(source2), destination: r2Destination() }),
  ).toEqual(replaced);
  expect(await get()).toEqual(replaced);

  await putSourceObject(source2.bucket, "kept.txt", "kept");
  expect(await getObjectText(r2S3Client(r2Main), name, "kept.txt")).toBe(
    "kept",
  );
  await waitForObject(name, "kept.txt");
  await putSourceObject(source2.bucket, "after-delete.txt", "late");

  expect(await del()).toEqual(off);
  expect(await get()).toEqual(off);

  await expect(
    getObjectText(r2S3Client(r2Main), name, "after-delete.txt"),
  ).rejects.toMatchObject({ name: "NoSuchKey" });
  // Objects that Sippy copied before the DELETE stay in the bucket.
  expect(await getObjectText(r2S3Client(r2Main), name, "kept.txt")).toBe(
    "kept",
  );
});

test("PUT with an S3-compatible source stores the bucket URL as sent", async () => {
  for (const url of [
    `https://s3.${source.region}.amazonaws.com/${source.bucket}`,
    `https://${source.bucket}.s3.${source.region}.amazonaws.com`,
  ]) {
    const expected = enabledWith({ provider: "s3", bucketUrl: url });
    expect(
      await enable({ source: s3Source(url), destination: r2Destination() }),
    ).toEqual(expected);
    expect(await get()).toEqual(expected);
  }
  expect(await del()).toEqual(off);
});

test("PUT refuses a request that leaves out a required property, and ignores unknown properties", async () => {
  const destination = r2Destination();
  expect(await put({})).toEqual(notWellFormed);
  expect(await put({ source: awsSource() })).toEqual(notWellFormed);
  expect(await put({ destination })).toEqual(notWellFormed);

  for (const key of [
    "provider",
    "bucket",
    "region",
    "accessKeyId",
    "secretAccessKey",
  ]) {
    expect(
      await put({ source: without(awsSource(), key), destination }),
    ).toEqual(notWellFormed);
  }
  const url = `https://s3.${source.region}.amazonaws.com/${source.bucket}`;
  for (const key of ["bucketUrl", "accessKeyId", "secretAccessKey"]) {
    expect(
      await put({ source: without(s3Source(url), key), destination }),
    ).toEqual(notWellFormed);
  }
  for (const key of ["bucket", "clientEmail", "privateKey"]) {
    expect(await put({ source: without(gcsSource, key), destination })).toEqual(
      notWellFormed,
    );
  }
  for (const key of ["accountName", "container", "accountKey"]) {
    expect(
      await put({ source: without(azureSource, key), destination }),
    ).toEqual(notWellFormed);
  }
  // An Azure source takes exactly one of accountKey and sasToken.
  expect(
    await put({
      source: { ...azureSource, sasToken: "sv=2022-11-02&sig=x" },
      destination,
    }),
  ).toEqual(notWellFormed);
  expect(
    await put({
      source: {
        ...without(azureSource, "accountKey"),
        sasToken: "sv=2022-11-02&sig=x",
      },
      destination,
    }),
  ).toEqual(badUpstream);

  for (const key of ["provider", "accessKeyId", "secretAccessKey"]) {
    expect(
      await put({
        source: awsSource(),
        destination: without(destination, key),
      }),
    ).toEqual(notWellFormed);
  }

  // A provider outside the model, and AWS properties sent as a GCS source.
  expect(
    await put({ source: { ...awsSource(), provider: "ftp" }, destination }),
  ).toEqual(notWellFormed);
  expect(
    await put({ source: { ...awsSource(), provider: "gcs" }, destination }),
  ).toEqual(notWellFormed);
  expect(
    await put({
      source: awsSource(),
      destination: { ...destination, provider: "aws" },
    }),
  ).toEqual(notWellFormed);
  expect(await get()).toEqual(off);

  const expected = enabledWith({
    provider: "aws",
    region: source.region,
    bucket: source.bucket,
  });
  // The client sends only the source and the destination, so the test sends
  // the unknown top-level property itself. The transport returns the whole
  // answer.
  expect(
    await call("PUT /accounts/{account_id}/r2/buckets/{bucket_name}/sippy", {
      path: { account_id: accountId, bucket_name: name },
      body: {
        source: { ...awsSource(), unknown: "x" },
        destination: { ...destination, unknown: "x" },
        unknown: "x",
      },
    }),
  ).toEqual(ok(expected));
  expect(await del()).toEqual(off);
});

test("PUT refuses source credentials that can't read the source, and keeps the current setting", async () => {
  const destination = r2Destination();
  const current = enabledWith({
    provider: "aws",
    region: source.region,
    bucket: source.bucket,
  });
  expect(await enable({ source: awsSource(), destination })).toEqual(current);

  const refused = [
    { ...awsSource(), secretAccessKey: "x".repeat(40) },
    // A region other than the bucket's.
    { ...awsSource(), region: "us-east-1" },
    { ...awsSource(), bucket: `${source.bucket}-missing` },
    // The credentials of the first source can't read the second source.
    { ...awsSource(), bucket: source2.bucket },
    gcsSource,
    azureSource,
  ];
  for (const src of refused) {
    expect(await enable({ source: src, destination })).toEqual(badUpstream);
  }
  expect(await get()).toEqual(current);
  expect(await del()).toEqual(off);
});

test("PUT refuses R2 credentials that can't write the bucket", async () => {
  expect(
    await enable({
      source: awsSource(),
      destination: { ...r2Destination(), secretAccessKey: "a".repeat(64) },
    }),
  ).toEqual(badR2);
  // A token that can write a different bucket.
  expect(
    await enable({ source: awsSource(), destination: r2Destination(r2Other) }),
  ).toEqual(badR2);
  // The source check comes before the destination check.
  expect(
    await enable({
      source: { ...awsSource(), secretAccessKey: "x".repeat(40) },
      destination: { ...r2Destination(), secretAccessKey: "a".repeat(64) },
    }),
  ).toEqual(badUpstream);
  expect(await get()).toEqual(off);
});

test("Sippy on an eu bucket needs the jurisdiction header and a token for the eu bucket, not one for the default bucket of the same name", async () => {
  expect(await get(eu, EU)).toEqual(off);
  expect(await get(name)).toEqual(off);
  // Without the header, the call addresses the default-jurisdiction bucket of
  // the same name, which the eu token can't write.
  expect(
    await enable({ source: awsSource(), destination: r2Destination(r2Eu) }, eu),
  ).toEqual(badR2);
  expect(await get(name)).toEqual(off);
  // A token for the default-jurisdiction bucket of the same name.
  expect(
    await enable(
      { source: awsSource(), destination: r2Destination(r2Main) },
      eu,
      EU,
    ),
  ).toEqual(badR2);

  const expected = enabledWith(
    { provider: "aws", region: source.region, bucket: source.bucket },
    eu,
    r2Eu,
  );
  expect(
    await enable(
      { source: awsSource(), destination: r2Destination(r2Eu) },
      eu,
      EU,
    ),
  ).toEqual(expected);
  expect(await get(eu, EU)).toEqual(expected);
  expect(await get(name)).toEqual(off);
  expect(await del(eu, EU)).toEqual(off);
});

test("GET and DELETE on a missing bucket return 10006, and PUT returns 10063", async () => {
  const missing = bucketName("sippy-none");
  expect(await get(missing)).toEqual(noSuchBucket);
  expect(await del(missing)).toEqual(noSuchBucket);
  expect(
    await enable(
      { source: awsSource(), destination: r2Destination() },
      missing,
    ),
  ).toEqual(badR2);
});
