import { randomBytes } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import { CloudWatchLogs as AwsCloudWatchLogs } from "@aws-sdk/client-cloudwatch-logs";
import { matchError } from "@notation/blueprints-core";
import {
  AwsError,
  AwsNetworkError,
  CloudWatchLogs,
  type DescribeLogGroupsOutput,
} from "../../../../blueprints/aws/cloudwatch-logs/index.ts";

export const region = process.env.AWS_REGION!;
// The AWS SDK client, for the commands that the blueprint doesn't describe,
// such as the account policies.
export const sdk = new AwsCloudWatchLogs({ region });
export const logs = new CloudWatchLogs({ region });

export type LogGroup = DescribeLogGroupsOutput["logGroups"][number];

// Entries that the blueprint lists for many calls.
export const missingGroup = {
  kind: "not found",
  code: "ResourceNotFoundException",
  status: 400,
  message: "The specified log group does not exist.",
};
export const standardOnly = {
  kind: "refused",
  code: "ValidationException",
  status: 400,
  message: "This operation is only supported on the Standard log class.",
};
// The entries without a message, which describe every error with their code
// that no other entry of the call describes.
export const invalidParameter = {
  kind: "invalid input",
  code: "InvalidParameterException",
  status: 400,
  callMayHaveApplied: false,
};
export const invalidValidation = {
  kind: "invalid input",
  code: "ValidationException",
  status: 400,
  callMayHaveApplied: false,
};

export function groupName(label: string): string {
  return `/bp/${label}/${randomBytes(4).toString("hex")}`;
}

// Awaits a call that must fail and returns the error that AWS answered with,
// as the call threw it: an AwsError, of the class of the kind of the
// blueprint error that it matched. Throws any other error, such as an
// AwsNetworkError, and fails when the call succeeds.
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
// the SDK's `$metadata`, which these read.
export function httpStatus(response: object): number | undefined {
  return (response as { $metadata?: { httpStatusCode?: number } }).$metadata
    ?.httpStatusCode;
}

export function withoutMetadata<T extends object>(response: T): T {
  const { $metadata, ...rest } = response as T & { $metadata?: unknown };
  return rest as T;
}

// Returns the log group with exactly this name, or undefined.
export async function describe(name: string): Promise<LogGroup | undefined> {
  const { logGroups } = await logs.describeLogGroups({
    logGroupNamePrefix: name,
  });
  return logGroups?.find((group) => group.logGroupName === name);
}

// Deletes a log group, and first turns off deletion protection. Ignores a
// group that doesn't exist.
export async function destroy(name: string): Promise<void> {
  for (let attempt = 0; ; attempt++) {
    try {
      await logs.putLogGroupDeletionProtection({
        logGroupIdentifier: name,
        deletionProtectionEnabled: false,
      });
      await logs.deleteLogGroup({ logGroupName: name });
      return;
    } catch (error) {
      const known = matchError(error, [
        logs.putLogGroupDeletionProtection,
        logs.deleteLogGroup,
      ]);
      if (known?.kind === "not found") return;
      if (known?.kind === "retry" && attempt < 5) {
        await sleep(2000);
        continue;
      }
      throw error;
    }
  }
}
