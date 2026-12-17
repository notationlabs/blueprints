import { randomUUID } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import { S3Vectors as Sdk, NotFoundException } from "@aws-sdk/client-s3vectors";
import { STS } from "@aws-sdk/client-sts";
import { expectError } from "../../helpers.ts";
import {
  AwsError,
  AwsInvalidInputError,
  AwsNetworkError,
  AwsNotFoundError,
  S3Vectors,
  type CreateVectorBucketInput,
  type CreateIndexInput,
} from "../../../blueprints/aws/s3vectors/index.ts";
import { fixtures } from "../fixtures.ts";

export const region = process.env.AWS_REGION!;
export const client = new S3Vectors({ region });
const sdk = new Sdk({ region });

export function name() {
  return "bp-s3v-" + randomUUID();
}

export async function account() {
  return (await new STS({ region }).getCallerIdentity({})).Account!;
}

export async function failure(call: Promise<unknown>): Promise<AwsError> {
  try {
    await call;
  } catch (error) {
    if (error instanceof AwsError && !(error instanceof AwsNetworkError))
      return error;
    throw error;
  }
  throw new Error("AWS accepted the request");
}

// The message is required because every invalid input has the same code.
export async function invalid(call: Promise<unknown>, message: string) {
  expectError(await failure(call), AwsInvalidInputError, {
    code: "ValidationException",
    status: 400,
    message,
  });
}

export function required(path: string) {
  return `1 validation error detected. Value at '/${path}' failed to satisfy constraint: Member must not be null`;
}

export function between(path: string, min: number, max: number) {
  return `1 validation error detected. Value at '/${path}' failed to satisfy constraint: Member must be between ${min} and ${max}, inclusive`;
}

export function lengthBetween(path: string, min: number, max: number) {
  return `1 validation error detected. Value with length {length} at '/${path}' failed to satisfy constraint: Member must have length between ${min} and ${max}, inclusive`;
}

export function oneOf(path: string, ...values: string[]) {
  return `1 validation error detected. Value at '/${path}' failed to satisfy constraint: Member must satisfy enum value set: [${values.join(", ")}]`;
}

export async function notFound(
  call: Promise<unknown>,
  resource: "vector bucket" | "index" | "vector bucket policy",
) {
  expectError(await failure(call), AwsNotFoundError, {
    code: "NotFoundException",
    status: 404,
    message: `The specified ${resource} could not be found`,
  });
}

export const bucketSelector =
  "Must specify either vectorBucketName or vectorBucketArn but not both";
export const indexSelector =
  "Must specify either indexArn or both vectorBucketName and indexName";

export function invalidIndexSelectors(
  vectorBucketName: string,
  indexName: string,
  indexArn: string,
) {
  return [
    {},
    { indexName },
    { vectorBucketName },
    { indexArn, indexName },
    { indexArn, vectorBucketName },
    { indexArn, vectorBucketName, indexName },
  ];
}

export async function until<T>(
  read: () => Promise<T>,
  done: (value: T) => boolean,
  timeout = 30_000,
  interval = 1_000,
) {
  const end = Date.now() + timeout;
  for (;;) {
    const value = await read();
    if (done(value)) return value;
    if (Date.now() >= end)
      throw new Error("Last read before timeout was " + JSON.stringify(value));
    await sleep(interval);
  }
}

async function remove(
  del: () => Promise<unknown>,
  get: () => Promise<unknown>,
) {
  try {
    await del();
  } catch (error) {
    if (!(error instanceof NotFoundException)) throw error;
  }
  await until(async () => {
    try {
      await get();
      return false;
    } catch (error) {
      if (error instanceof NotFoundException) return true;
      throw error;
    }
  }, Boolean);
}

export const settings = {
  indexName: "documents",
  dataType: "float32",
  dimension: 2,
  distanceMetric: "cosine",
} as const;

// Register by returned ARN so that an unexpected success in a refusal test is cleaned up too.
export function resources() {
  const register = fixtures();
  async function bucket(
    input: CreateVectorBucketInput = { vectorBucketName: name() },
  ) {
    const { vectorBucketArn } = await client.createVectorBucket(input);
    register(vectorBucketArn, () =>
      remove(
        () => sdk.deleteVectorBucket({ vectorBucketArn }),
        () => sdk.getVectorBucket({ vectorBucketArn }),
      ),
    );
    return { vectorBucketName: input.vectorBucketName, vectorBucketArn };
  }
  async function index(input: CreateIndexInput) {
    const { indexArn } = await client.createIndex(input);
    register(indexArn, () =>
      remove(
        () => sdk.deleteIndex({ indexArn }),
        () => sdk.getIndex({ indexArn }),
      ),
    );
    return { indexName: input.indexName, indexArn };
  }
  return { bucket, index, register };
}
