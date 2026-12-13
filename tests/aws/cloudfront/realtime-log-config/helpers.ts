import { setTimeout as sleep } from "node:timers/promises";
import { STS } from "@aws-sdk/client-sts";
import { afterAll } from "vitest";
import {
  AwsError,
  AwsNetworkError,
  CloudFront,
  type CreateRealtimeLogConfigInput,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { credentials, name, region, sdk } from "../helpers.ts";

export const cloudfront = new CloudFront({ region, credentials });

let account: Promise<string> | undefined;
/** The ID of the account of the admin credentials. */
export function accountId(): Promise<string> {
  account ??= new STS({ region, credentials })
    .getCallerIdentity({})
    .then(({ Account }) => Account!);
  return account;
}

/**
 * An endpoint of a stream and a role of the test account that don't exist.
 * CloudFront doesn't check that they exist, and the account's service control
 * policy denies kinesis:CreateStream, so the tests use names.
 */
export async function endpoint(
  stream = "bp-rlc-stream",
  role = "bp-rlc-role",
): Promise<CreateRealtimeLogConfigInput["EndPoints"]> {
  const account = await accountId();
  return [
    {
      StreamType: "Kinesis",
      KinesisStreamConfig: {
        RoleARN: `arn:aws:iam::${account}:role/${role}`,
        StreamARN: `arn:aws:kinesis:us-east-1:${account}:stream/${stream}`,
      },
    },
  ];
}

/** The fields that the CloudFront docs list, in the docs' order. */
export const DOCUMENTED_FIELDS = [
  "timestamp",
  "c-ip",
  "s-ip",
  "time-to-first-byte",
  "sc-status",
  "sc-bytes",
  "cs-method",
  "cs-protocol",
  "cs-host",
  "cs-uri-stem",
  "cs-bytes",
  "x-edge-location",
  "x-edge-request-id",
  "x-host-header",
  "time-taken",
  "cs-protocol-version",
  "c-ip-version",
  "cs-user-agent",
  "cs-referer",
  "cs-cookie",
  "cs-uri-query",
  "x-edge-response-result-type",
  "x-forwarded-for",
  "ssl-protocol",
  "ssl-cipher",
  "x-edge-result-type",
  "fle-encrypted-fields",
  "fle-status",
  "sc-content-type",
  "sc-content-len",
  "sc-range-start",
  "sc-range-end",
  "c-port",
  "x-edge-detailed-result-type",
  "c-country",
  "cs-accept-encoding",
  "cs-accept",
  "cache-behavior-path-pattern",
  "cs-headers",
  "cs-header-names",
  "cs-headers-count",
  "primary-distribution-id",
  "primary-distribution-dns-name",
  "origin-fbl",
  "origin-lbl",
  "asn",
  "cmcd-encoded-bitrate",
  "cmcd-buffer-length",
  "cmcd-buffer-starvation",
  "cmcd-content-id",
  "cmcd-object-duration",
  "cmcd-deadline",
  "cmcd-measured-throughput",
  "cmcd-next-object-request",
  "cmcd-next-range-request",
  "cmcd-object-type",
  "cmcd-playback-rate",
  "cmcd-requested-maximum-throughput",
  "cmcd-streaming-format",
  "cmcd-session-id",
  "cmcd-stream-type",
  "cmcd-startup",
  "cmcd-top-bitrate",
  "cmcd-version",
  "r-host",
  "sr-reason",
  "x-edge-mqcs",
  "distribution-tenant-id",
  "connection-id",
  "viewer-request-log-data",
  "viewer-response-log-data",
] as const;

/** A name that no other run uses. */
export const configName = (label = "rlc") => name(label);

/**
 * Deletes a configuration by its name. Ignores one that doesn't exist. Retries
 * while CloudFront throttles the lanes that share the account.
 */
export async function destroyConfig(Name: string): Promise<void> {
  // A test that tries an empty name creates nothing.
  if (!Name) return;
  await unthrottled(async () => {
    try {
      await sdk.deleteRealtimeLogConfig({ Name });
    } catch (error) {
      if ((error as { name?: string }).name === "NoSuchRealtimeLogConfig") {
        return;
      }
      throw error;
    }
  });
}

/**
 * Registers an afterAll that deletes every configuration that the returned
 * function creates, and returns a function that creates one with a new name,
 * sampling rate 5, the field `timestamp` and `endpoint()`, unless the input
 * gives them, and returns CreateRealtimeLogConfig's answer.
 * `create.track(name)` deletes a configuration that a test created itself.
 */
export function configs() {
  const names: string[] = [];
  afterAll(async () => {
    for (const Name of names) await destroyConfig(Name);
  });
  const create = async (input: Partial<CreateRealtimeLogConfigInput> = {}) => {
    const Name = input.Name ?? configName();
    names.push(Name);
    return cloudfront.createRealtimeLogConfig({
      SamplingRate: 5,
      Fields: ["timestamp"],
      EndPoints: await endpoint(),
      ...input,
      Name,
    });
  };
  create.track = (Name: string) => names.push(Name);
  return create;
}

/**
 * Makes the call that `call` starts, again while CloudFront answers
 * Throttling. The lanes that test CloudFront at the same time share the
 * account's rate limits.
 */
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

/** The blueprint's entry of a value that the calls refuse. */
export const invalidArgument = (message: string) => ({
  kind: "invalid input",
  code: "InvalidArgument",
  status: 400,
  message,
});
