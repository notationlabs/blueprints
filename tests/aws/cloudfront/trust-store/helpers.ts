import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { S3 } from "@aws-sdk/client-s3";
import { afterAll, beforeAll } from "vitest";
import {
  AwsError,
  AwsNetworkError,
  CloudFront,
  type CreateTrustStoreInput,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { credentials, name, region, sdk } from "../helpers.ts";

export const cloudfront = new CloudFront({ region, credentials });

// The account's service control policy denies creating S3 buckets in
// us-east-1. The tests keep their bundles in eu-north-1.
export const bucketRegion = "eu-north-1";
export const s3 = new S3({ region: bucketRegion, credentials });

/**
 * A new self-signed certificate in PEM, made with openssl: a CA certificate,
 * unless `ca` is false.
 */
export function certificate({ ca = true, cn = name("ca") } = {}): string {
  const dir = mkdtempSync(join(tmpdir(), "bp-ts-"));
  try {
    execFileSync(
      "openssl",
      [
        "req",
        "-x509",
        "-newkey",
        "ec",
        "-pkeyopt",
        "ec_paramgen_curve:prime256v1",
        "-nodes",
        "-keyout",
        join(dir, "key.pem"),
        "-out",
        join(dir, "cert.pem"),
        "-days",
        "30",
        "-subj",
        `/CN=${cn}`,
        "-addext",
        ca ? "basicConstraints=critical,CA:TRUE" : "basicConstraints=CA:FALSE",
        ...(ca ? ["-addext", "keyUsage=critical,keyCertSign,cRLSign"] : []),
      ],
      { stdio: "pipe" },
    );
    return readFileSync(join(dir, "cert.pem"), "utf8");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** The S3 location of a bundle, as a trust store's source takes it. */
export type Location = {
  Bucket: string;
  Key: string;
  Region: string;
  Version?: string;
};

/**
 * Call it after `trustStores()`, so that its afterAll runs first: Vitest runs
 * the afterAll hooks in reverse order and stops at the first that throws.
 *
 * Registers a beforeAll that creates a versioned S3 bucket in eu-north-1 and an
 * afterAll that empties and deletes it. `put(body)` uploads a bundle and
 * returns its location, with the object's version.
 */
export function bundles() {
  const Bucket = name("ts").toLowerCase();
  beforeAll(async () => {
    await s3.createBucket({
      Bucket,
      CreateBucketConfiguration: { LocationConstraint: bucketRegion },
    });
    await s3.putBucketVersioning({
      Bucket,
      VersioningConfiguration: { Status: "Enabled" },
    });
  });
  afterAll(async () => {
    const versions = await s3.listObjectVersions({ Bucket });
    const objects = [
      ...(versions.Versions ?? []),
      ...(versions.DeleteMarkers ?? []),
    ].map(({ Key, VersionId }) => ({ Key: Key!, VersionId }));
    if (objects.length) {
      await s3.deleteObjects({ Bucket, Delete: { Objects: objects } });
    }
    await s3.deleteBucket({ Bucket });
  });
  const put = async (
    body: string,
    Key = `${name("bundle")}.pem`,
  ): Promise<Location> => {
    const { VersionId } = await s3.putObject({ Bucket, Key, Body: body });
    return { Bucket, Key, Region: bucketRegion, Version: VersionId };
  };
  return { Bucket, put };
}

/** A source of a trust store at `location`. */
export function source(location: Location) {
  return { CaCertificatesBundleS3Location: location };
}

// Makes the call that `call` starts, again while CloudFront answers
// Throttling. Other tests share the account's rate limits.
export async function unthrottled<T>(call: () => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await call();
    } catch (error) {
      const code =
        (error as { code?: string }).code ?? (error as { name?: string }).name;
      if (code !== "Throttling" || attempt >= 20) throw error;
      await sleep(2000 + Math.random() * 3000);
    }
  }
}

/** Deletes a trust store that a test created. Ignores one that doesn't exist. */
export async function destroyTrustStore(Id: string): Promise<void> {
  try {
    await unthrottled(async () => {
      const { ETag } = await sdk.getTrustStore({ Identifier: Id });
      await sdk.deleteTrustStore({ Id, IfMatch: ETag });
    });
  } catch (error) {
    if ((error as { name?: string }).name === "EntityNotFound") return;
    throw error;
  }
}

/**
 * Registers an afterAll that deletes every trust store that the returned
 * function creates. The function creates a trust store with a new name from
 * `input` and returns CreateTrustStore's answer. `create.track(id)` registers
 * a trust store that a test created itself.
 */
export function trustStores() {
  const ids = new Set<string>();
  afterAll(async () => {
    const errors: unknown[] = [];
    for (const id of ids) {
      await destroyTrustStore(id).catch((error) => errors.push(error));
    }
    if (errors.length) throw new AggregateError(errors);
  });
  const create = async (
    input: Omit<CreateTrustStoreInput, "Name"> & { Name?: string },
  ) => {
    const answer = await unthrottled(() =>
      cloudfront.createTrustStore({ Name: name("ts"), ...input }),
    );
    ids.add(answer.TrustStore!.Id!);
    return answer;
  };
  create.track = (id: string) => ids.add(id);
  create.destroy = async (id: string) => {
    await destroyTrustStore(id);
    ids.delete(id);
  };
  return create;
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

/** An ID in the form of a trust store's that no trust store has. */
export const missingId = "ts_3NQW00000000000000000000000";

// The blueprint's error entries that the tests check.
export const notFound = {
  kind: "not found",
  code: "EntityNotFound",
  status: 404,
  message: "The specified trust store does not exist.",
} as const;
export const bundleNotFound = {
  kind: "not found",
  code: "EntityNotFound",
  status: 404,
  message: "The specified CA Certificates Bundle does not exist.",
} as const;
export const invalidBundle = {
  kind: "invalid input",
  code: "InvalidArgument",
  status: 400,
  message: "The request contains an invalid CA Certificates Bundle.",
} as const;
export const invalidName = {
  kind: "invalid input",
  code: "InvalidArgument",
  status: 400,
  message: "Name format is invalid",
} as const;
