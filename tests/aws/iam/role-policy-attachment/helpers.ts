import { randomBytes } from "node:crypto";
import { afterAll } from "vitest";
import {
  destroyRole,
  iam,
  permissionsPolicy,
  roleName,
  sdk,
  trustPolicy,
} from "../helpers.ts";

export const lambdaBasic =
  "arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole";
export const readOnly = "arn:aws:iam::aws:policy/ReadOnlyAccess";
export const cloudWatchReadOnly =
  "arn:aws:iam::aws:policy/CloudWatchReadOnlyAccess";
export const s3ReadOnly = "arn:aws:iam::aws:policy/AmazonS3ReadOnlyAccess";

export function hex(): string {
  return randomBytes(4).toString("hex");
}

// Registers cleanup for the file: every role made by `createRole` and every
// policy made by `createPolicy` is deleted after the file's tests.
export function resources() {
  const roles: string[] = [];
  const policies: string[] = [];
  afterAll(async () => {
    for (const name of roles) await destroyRole(name);
    for (const arn of policies) await destroyPolicy(arn);
  });
  return {
    // Creates a role that Lambda can assume, and returns its name and the
    // account's ID.
    async createRole(label: string) {
      const name = roleName(label);
      roles.push(name);
      const { Role } = await iam.createRole({
        RoleName: name,
        AssumeRolePolicyDocument: trustPolicy(),
      });
      return { name, arn: Role.Arn, account: Role.Arn.split(":")[4] };
    },
    // A name for a role that is never created, deleted after the file in
    // case a test creates it.
    missingRole(label: string) {
      const name = roleName(label);
      roles.push(name);
      return name;
    },
    // Creates a customer managed policy and returns its ARN.
    async createPolicy(label: string) {
      const { Policy } = await sdk.createPolicy({
        PolicyName: roleName(label),
        PolicyDocument: permissionsPolicy(),
      });
      policies.push(Policy!.Arn!);
      return Policy!.Arn!;
    },
  };
}

// Deletes a customer managed policy, first detaching it from every role.
// Ignores a policy that doesn't exist.
export async function destroyPolicy(arn: string): Promise<void> {
  try {
    const { PolicyRoles } = await sdk.listEntitiesForPolicy({
      PolicyArn: arn,
    });
    for (const { RoleName } of PolicyRoles ?? []) {
      await sdk.detachRolePolicy({ RoleName, PolicyArn: arn });
    }
    await sdk.deletePolicy({ PolicyArn: arn });
  } catch (error) {
    if ((error as { name?: string }).name === "NoSuchEntityException") return;
    throw error;
  }
}

// The ARNs of the policies attached to a role, in the order that
// ListAttachedRolePolicies returns them.
export async function attached(name: string): Promise<string[]> {
  const { AttachedPolicies } = await iam.listAttachedRolePolicies({
    RoleName: name,
  });
  return AttachedPolicies.map((policy) => policy.PolicyArn);
}
