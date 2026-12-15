import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { S3 } from "@aws-sdk/client-s3";
import { afterAll, beforeAll } from "vitest";
import {
  AwsError,
  AwsNetworkError,
  type CreateTrustStoreInput,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { credentials, name, sdk } from "../helpers.ts";
import { cloudfront, retryThrottled } from "../function/helpers.ts";

export { cloudfront };

export const bucketRegion = "eu-west-2";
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
 * Registers a beforeAll that creates a versioned S3 bucket and an
 * afterAll that empties and deletes it. `put(body)` uploads a bundle and
 * returns its location, with the object's version.
 */
export function bundles(region: "us-east-1" | "eu-west-2" = bucketRegion) {
  const client = new S3({ region, credentials });
  const Bucket = name("ts").toLowerCase();
  beforeAll(async () => {
    await client.createBucket({
      Bucket,
      CreateBucketConfiguration:
        region === "us-east-1" ? undefined : { LocationConstraint: region },
    });
    await client.putBucketVersioning({
      Bucket,
      VersioningConfiguration: { Status: "Enabled" },
    });
  });
  afterAll(async () => {
    const versions = await client.listObjectVersions({ Bucket });
    const objects = [
      ...(versions.Versions ?? []),
      ...(versions.DeleteMarkers ?? []),
    ].map(({ Key, VersionId }) => ({ Key: Key!, VersionId }));
    if (objects.length) {
      await client.deleteObjects({ Bucket, Delete: { Objects: objects } });
    }
    await client.deleteBucket({ Bucket });
  });
  const put = async (
    body: string,
    Key = `${name("bundle")}.pem`,
  ): Promise<Location> => {
    const { VersionId } = await client.putObject({ Bucket, Key, Body: body });
    return { Bucket, Key, Region: region, Version: VersionId };
  };
  return { Bucket, put };
}

/** A source of a trust store at `location`. */
export function source(location: Location) {
  return { CaCertificatesBundleS3Location: location };
}

export async function listTrustStorePage(Id: string) {
  let Marker: string | undefined;
  do {
    const page = await cloudfront.listTrustStores({ MaxItems: 100, Marker });
    if (page.TrustStoreList?.some((store) => store.Id === Id)) return page;
    Marker = page.NextMarker;
  } while (Marker);
  throw new Error(`ListTrustStores did not return ${Id}`);
}

/** Deletes a trust store that a test created. Ignores one that doesn't exist. */
export async function destroyTrustStore(Id: string): Promise<void> {
  try {
    await retryThrottled(async () => {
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
    const answer = await cloudfront.createTrustStore({
      Name: name("ts"),
      ...input,
    });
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
