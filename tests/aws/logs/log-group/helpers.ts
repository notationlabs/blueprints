import { randomBytes } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import {
  CloudWatchLogsClient,
  DeleteLogGroupCommand,
  DescribeLogGroupsCommand,
  PutLogGroupDeletionProtectionCommand,
  type LogGroup,
} from "@aws-sdk/client-cloudwatch-logs";
import { errors } from "../../../../blueprints/aws/logs/log-group.ts";
import { match } from "../../../../blueprints/errors.ts";

export const region = process.env.AWS_REGION!;
export const logs = new CloudWatchLogsClient({ region });

export function groupName(label: string): string {
  return `/bp/${label}/${randomBytes(4).toString("hex")}`;
}

export interface CaughtError {
  name: string;
  message: string;
  status: number | undefined;
}

// Runs `fn` and returns the error it throws. Fails when `fn` succeeds.
export async function caught(fn: () => Promise<unknown>): Promise<CaughtError> {
  try {
    await fn();
  } catch (error: any) {
    return {
      name: error.name,
      message: error.message,
      status: error.$metadata?.httpStatusCode,
    };
  }
  throw new Error("expected the call to fail, but it succeeded");
}

// Returns the log group with exactly this name, or undefined.
export async function describe(name: string): Promise<LogGroup | undefined> {
  const { logGroups } = await logs.send(
    new DescribeLogGroupsCommand({ logGroupNamePrefix: name }),
  );
  return logGroups?.find((group) => group.logGroupName === name);
}

// Deletes a log group, and first turns off deletion protection. Ignores a
// group that doesn't exist.
export async function destroy(name: string): Promise<void> {
  for (let attempt = 0; ; attempt++) {
    try {
      await logs.send(
        new PutLogGroupDeletionProtectionCommand({
          logGroupIdentifier: name,
          deletionProtectionEnabled: false,
        }),
      );
      await logs.send(new DeleteLogGroupCommand({ logGroupName: name }));
      return;
    } catch (error) {
      const known =
        match(errors.PutLogGroupDeletionProtection, error) ??
        match(errors.DeleteLogGroup, error);
      if (known?.kind === "not found") return;
      if (known?.kind === "retry" && attempt < 5) {
        await sleep(2000);
        continue;
      }
      throw error;
    }
  }
}
