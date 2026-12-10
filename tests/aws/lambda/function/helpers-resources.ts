import { GetCallerIdentityCommand, STSClient } from "@aws-sdk/client-sts";
import { afterAll } from "vitest";
import { region } from "../helpers.ts";

let caller: Promise<{ account: string; arn: string }> | undefined;

// The account that the tests run in, and the ARN of the identity that makes
// their calls.
export function identity(): Promise<{ account: string; arn: string }> {
  caller ??= new STSClient({ region })
    .send(new GetCallerIdentityCommand({}))
    .then(({ Account, Arn }) => ({ account: Account!, arn: Arn! }));
  return caller;
}

export async function accountId(): Promise<string> {
  return (await identity()).account;
}

// Registers an afterAll that runs the cleanups that the returned function is
// given, last first, so that a resource is deleted before the resources it
// depends on. A cleanup that fails is logged and the others still run.
export function cleanups(): (cleanup: () => Promise<unknown>) => void {
  const list: Array<() => Promise<unknown>> = [];
  afterAll(async () => {
    for (const cleanup of list.reverse()) {
      try {
        await cleanup();
      } catch (error) {
        console.error("cleanup failed", error);
      }
    }
  });
  return (cleanup) => list.push(cleanup);
}
