import { setTimeout as sleep } from "node:timers/promises";
import { S3 } from "@aws-sdk/client-s3";
import { afterAll, beforeAll } from "vitest";
import {
  AwsError,
  AwsNetworkError,
  CloudFront,
  type CreateKeyValueStoreInput,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { credentials, name, region, sdk } from "../helpers.ts";

export const cloudfront = new CloudFront({ region, credentials });

/** The ETag that CloudFront gives each new store. */
export const FIRST_ETAG = "ETVPDKIKX0DER";

// Retries a call while CloudFront throttles the account, whose rate limit the
// other tests of the account share.
export async function retrying<T>(call: () => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await call();
    } catch (error) {
      const code =
        (error as { code?: string; name?: string }).code ??
        (error as { name?: string }).name;
      if (attempt < 10 && code === "Throttling") {
        await sleep(2000 * (attempt + 1));
        continue;
      }
      throw error;
    }
  }
}

/** Deletes a store that a test created. Ignores one that doesn't exist. */
export async function destroyStore(Name: string): Promise<void> {
  await retrying(async () => {
    try {
      const { ETag } = await sdk.describeKeyValueStore({ Name });
      await sdk.deleteKeyValueStore({ Name, IfMatch: ETag });
    } catch (error) {
      if ((error as { name?: string }).name === "EntityNotFound") return;
      throw error;
    }
  });
}

/**
 * Registers an afterAll that deletes each store that the returned function
 * creates. The function creates a store with a new name and `input` on top,
 * and returns CreateKeyValueStore's answer. `create.track(name)` registers a
 * store that a test created itself.
 */
export function stores() {
  const names = new Set<string>();
  afterAll(async () => {
    for (const Name of names) await destroyStore(Name);
  });
  const create = async (input: Partial<CreateKeyValueStoreInput> = {}) => {
    const Name = input.Name ?? name("kvs");
    names.add(Name);
    return retrying(() => cloudfront.createKeyValueStore({ Name, ...input }));
  };
  create.track = (Name: string) => names.add(Name);
  return create;
}

/**
 * Reads the store until it is READY and returns the read's answer and how
 * many seconds the store took.
 */
export async function waitReady(Name: string) {
  const start = Date.now();
  for (;;) {
    const answer = await retrying(() =>
      cloudfront.describeKeyValueStore({ Name }),
    );
    if (answer.KeyValueStore.Status !== "PROVISIONING") {
      return { answer, seconds: (Date.now() - start) / 1000 };
    }
    await sleep(2000);
  }
}

// The region of the bucket of the import tests. The account's service control
// policy refuses buckets in us-east-1.
const bucketRegion = "eu-north-1";
const s3 = new S3({ region: bucketRegion, credentials });

/**
 * Registers a beforeAll that creates an S3 bucket, and an afterAll that
 * deletes it with the objects that `put` puts in it. `put` returns the ARN of
 * the object.
 */
export function importBucket() {
  const Bucket = name("kvs");
  const keys = new Set<string>();
  beforeAll(async () => {
    await s3.createBucket({
      Bucket,
      CreateBucketConfiguration: { LocationConstraint: bucketRegion },
    });
  });
  afterAll(async () => {
    for (const Key of keys) await s3.deleteObject({ Bucket, Key });
    await s3.deleteBucket({ Bucket });
  });
  return {
    arn: (Key: string) => `arn:aws:s3:::${Bucket}/${Key}`,
    put: async (Key: string, Body: string) => {
      keys.add(Key);
      await s3.putObject({ Bucket, Key, Body });
      return `arn:aws:s3:::${Bucket}/${Key}`;
    },
  };
}

/** The body of an import source with `pairs`. */
export function importFile(pairs: Record<string, string>): string {
  return JSON.stringify({
    data: Object.entries(pairs).map(([key, value]) => ({ key, value })),
  });
}

/**
 * Creates a CloudFront function, with the SDK, that is associated with the
 * store and answers the value of `key` in the store as its status
 * description. Returns the function's name and ETag.
 */
export async function readingFunction(storeArn: string, key = "a") {
  const Name = name("kvs-fn");
  const code = [
    "import cf from 'cloudfront';",
    "const kvs = cf.kvs();",
    "async function handler(event) {",
    `  return { statusCode: 200, statusDescription: await kvs.get(${JSON.stringify(key)}) };`,
    "}",
  ].join("\n");
  const answer = await retrying(() =>
    sdk.createFunction({
      Name,
      FunctionCode: new TextEncoder().encode(code),
      FunctionConfig: {
        Comment: "",
        Runtime: "cloudfront-js-2.0",
        KeyValueStoreAssociations: {
          Quantity: 1,
          Items: [{ KeyValueStoreARN: storeArn }],
        },
      },
    }),
  );
  return { Name, ETag: answer.ETag! };
}

/** Deletes a function that a test created. */
export async function destroyFunction(Name: string): Promise<void> {
  await retrying(async () => {
    const { ETag } = await sdk.describeFunction({ Name });
    await sdk.deleteFunction({ Name, IfMatch: ETag });
  });
}

/** Runs the function's DEVELOPMENT stage on a viewer request. */
export async function runFunction(Name: string, IfMatch: string) {
  const event = {
    version: "1.0",
    context: { eventType: "viewer-request" },
    viewer: { ip: "192.0.2.1" },
    request: {
      method: "GET",
      uri: "/",
      headers: {},
      cookies: {},
      querystring: {},
    },
  };
  const { TestResult } = await retrying(() =>
    sdk.testFunction({
      Name,
      IfMatch,
      Stage: "DEVELOPMENT",
      EventObject: new TextEncoder().encode(JSON.stringify(event)),
    }),
  );
  return TestResult!;
}

// Awaits a call that must fail and returns the error that AWS answered with,
// as the call threw it. Throws any other error, and fails when the call
// succeeds.
export async function failure(promise: Promise<unknown>): Promise<AwsError> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof AwsError && !(error instanceof AwsNetworkError)) {
      return error;
    }
    throw error;
  }
  throw new Error("expected the call to fail, but it succeeded");
}

// The client returns the SDK's response as it is. Its output types leave out
// the SDK's `$metadata`.
export function withoutMetadata<T extends object>(response: T): T {
  const { $metadata, ...rest } = response as T & { $metadata?: unknown };
  return rest as T;
}

// The blueprint's error entries that the tests check.
export const malformed = {
  kind: "invalid input",
  code: "MalformedXML",
  status: 400,
} as const;
export const invalidArgument = {
  kind: "invalid input",
  code: "InvalidArgument",
  status: 400,
} as const;
export const entityNotFound = {
  kind: "not found",
  code: "EntityNotFound",
  status: 404,
  message: "The specified KeyValueStore does not exist.",
} as const;
