import { expect } from "vitest";
import { GetCallerIdentityCommand, STSClient } from "@aws-sdk/client-sts";
import type { ErrorEntry } from "@notation/blueprints-core";
import { findErrorEntry } from "@notation/blueprints-core/internal";
import type {
  AwsError,
  CreateRoleInput,
} from "../../../../blueprints/aws/iam/index.ts";
import { expectError } from "../../../helpers.ts";
import { destroyRole, iam, region, roleName, trustPolicy } from "../helpers.ts";

// The test account's ID.
export async function accountId(): Promise<string> {
  const sts = new STSClient({ region });
  return (await sts.send(new GetCallerIdentityCommand({}))).Account!;
}

// The roles that a test file creates, which `destroyRoles` deletes.
export function roleTracker() {
  const names: string[] = [];
  return {
    // A unique role name, deleted by `destroyRoles` whether or not a role of
    // the name is created.
    name(label: string): string {
      const name = roleName(label);
      names.push(name);
      return name;
    },
    // Creates a role with a Lambda trust policy and the rest of `input`.
    async create(label: string, input: Partial<CreateRoleInput> = {}) {
      const name = this.name(label);
      await iam.createRole({
        RoleName: name,
        AssumeRolePolicyDocument: trustPolicy(),
        ...input,
      });
      return name;
    },
    async destroyRoles(): Promise<void> {
      for (const name of names) await destroyRole(name);
    },
  };
}

// Whether a role of the name exists.
export async function roleExists(name: string): Promise<boolean> {
  try {
    await iam.getRole({ RoleName: name });
    return true;
  } catch (error) {
    if ((error as AwsError).code === "NoSuchEntityException") return false;
    throw error;
  }
}

// Asserts AWS's code, status and message first, so that an answer that no
// entry of the blueprint describes still shows what AWS answered, and then
// the class and entry with expectError.
export function expectAnswer(
  error: AwsError,
  Class: abstract new (...args: never[]) => Error,
  entry: Omit<ErrorEntry, "kind"> & { readonly kind?: string },
) {
  expect({ code: error.code, status: error.status }).toEqual({
    code: entry.code,
    status: entry.status,
  });
  if (entry.message !== undefined) {
    expect(findErrorEntry([entry as ErrorEntry], error), error.message).toBe(
      entry,
    );
  }
  expectError(error, Class, entry);
}

// The answer to a value that breaks a constraint of the API model, which AWS
// checks before IAM sees the request.
export function validationError(message: string) {
  return {
    kind: "invalid input",
    code: "ValidationError",
    status: 400,
    message,
  };
}
