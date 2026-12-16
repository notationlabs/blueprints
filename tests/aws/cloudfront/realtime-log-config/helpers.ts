import { STS } from "@aws-sdk/client-sts";
import { afterAll } from "vitest";
import { type CreateRealtimeLogConfigInput } from "../../../../blueprints/aws/cloudfront/index.ts";
import {
  destroyAll,
  cloudfront,
  retryThrottled as unthrottled,
  credentials,
  name,
  region,
  sdk,
} from "../helpers.ts";

export { cloudfront, unthrottled };
export { failure, withoutMetadata } from "../helpers.ts";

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
    await destroyAll(names, destroyConfig);
  }, 1_800_000);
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

/** The blueprint's entry of a value that the calls refuse. */
export const invalidArgument = (message: string) => ({
  kind: "invalid input",
  code: "InvalidArgument",
  status: 400,
  message,
});
