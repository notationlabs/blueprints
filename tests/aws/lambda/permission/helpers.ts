import { GetCallerIdentityCommand, STSClient } from "@aws-sdk/client-sts";
import { expect } from "vitest";
import type { ErrorEntry } from "@notation/blueprints-core";
import { findErrorEntry } from "@notation/blueprints-core/internal";
import { expectError } from "../../../helpers.ts";
import { functions, lambda, region, roles, waitReady } from "../helpers.ts";

// The ID of the test account.
export async function accountId(): Promise<string> {
  const { Account } = await new STSClient({ region }).send(
    new GetCallerIdentityCommand({}),
  );
  return Account!;
}

// Registers the clean-up of a role and of the functions that the returned
// function creates. Every function of the file uses the one role, which is
// created with the first function.
export function resources() {
  const role = roles();
  const create = functions();
  let roleArn: Promise<string> | undefined;
  const createFunction = async (label: string, FunctionName?: string) => {
    roleArn ??= role("perm");
    const created = await create(
      label,
      await roleArn,
      FunctionName ? { FunctionName } : {},
    );
    await waitReady(created.FunctionName!);
    return created;
  };
  return { role: () => (roleArn ??= role("perm")), createFunction };
}

// The statements of the function's policy, parsed.
export async function statements(
  FunctionName: string,
  Qualifier?: string,
): Promise<Array<Record<string, unknown>>> {
  const { Policy } = await lambda.getPolicy({ FunctionName, Qualifier });
  return JSON.parse(Policy).Statement;
}

// Checks the error's code, status and message against the entry first, and
// its class last, so that a test that fails only on the class shows it.
export function expectEntry(
  error: unknown,
  Class: abstract new (...args: never[]) => Error,
  entry: Omit<ErrorEntry, "kind"> & { readonly kind?: string },
) {
  const { code, status, message } = error as {
    code?: string;
    status?: number;
    message: string;
  };
  expect({ code, status }).toEqual({ code: entry.code, status: entry.status });
  expect(findErrorEntry([entry as ErrorEntry], error), message).toBe(entry);
  expectError(error, Class, entry);
}

// The answer to a call on a policy or a function that doesn't exist.
export const noPolicy = {
  kind: "not found",
  code: "ResourceNotFoundException",
  status: 404,
  message: "The resource you requested does not exist.",
};

// AWS's answer to an input that fails the model's constraints. The blueprint
// has no entry for it; `invalid input` is the kind proposed.
export function validation(message: string) {
  return {
    kind: "invalid input",
    code: "ValidationException",
    status: 400,
    message,
  };
}
