import { afterAll, expect, test } from "vitest";
import {
  destroyRole,
  failure,
  iam,
  roleName,
  trustPolicy,
} from "../helpers.ts";
import {
  AwsInvalidInputError,
  AwsNotFoundError,
  type CreateRoleInput,
} from "../../../../blueprints/aws/iam/index.ts";
import { expectError } from "../../../helpers.ts";
import { expectValidation, notFound } from "./helpers-core.ts";

// Every name goes here, so that a create that the test expected to be refused
// but that made a role is deleted.
const names: string[] = [];
// Deleting a role takes several calls, so deleting many takes longer than a
// hook's default timeout.
afterAll(async () => {
  for (const name of names) await destroyRole(name);
}, 120_000);

// Makes a create that must be refused, checks that the name has no role
// afterwards, and returns the error.
async function refusedCreate(input: Partial<CreateRoleInput>) {
  const name = roleName("refused");
  names.push(name);
  const error = await failure(
    iam.createRole({
      RoleName: name,
      AssumeRolePolicyDocument: trustPolicy(),
      ...input,
    }),
  );
  expectError(
    await failure(iam.getRole({ RoleName: name })),
    AwsNotFoundError,
    notFound(name),
  );
  return error;
}

function malformed(message: string) {
  return {
    kind: "invalid input",
    code: "MalformedPolicyDocumentException",
    status: 400,
    message,
  };
}

test("a trust policy with a statement without Principal, without statements, or with an unknown service principal is refused with MalformedPolicyDocumentException, and makes no role", async () => {
  expectError(
    await refusedCreate({
      AssumeRolePolicyDocument: JSON.stringify({
        Version: "2012-10-17",
        Statement: [{ Effect: "Allow", Action: "sts:AssumeRole" }],
      }),
    }),
    AwsInvalidInputError,
    malformed("Missing required field Principal"),
  );
  expectError(
    await refusedCreate({
      AssumeRolePolicyDocument: JSON.stringify({ Version: "2012-10-17" }),
    }),
    AwsInvalidInputError,
    malformed("Policy has no statements"),
  );
  expectError(
    await refusedCreate({
      AssumeRolePolicyDocument: trustPolicy("bp-not-a-service"),
    }),
    AwsInvalidInputError,
    malformed('Invalid principal in policy: "SERVICE":"bp-not-a-service"'),
  );
});

test("an empty trust policy is refused with a ValidationError that it must contain only printable ASCII characters, and makes no role", async () => {
  expectValidation(
    await refusedCreate({ AssumeRolePolicyDocument: "" }),
    "The specified value for assumeRolePolicyDocument is invalid. It must contain only printable ASCII characters.",
  );
});

test("a create without AssumeRolePolicyDocument is refused by the service with a ValidationError that the member must not be null, and makes no role", async () => {
  expectValidation(
    await refusedCreate({ AssumeRolePolicyDocument: undefined }),
    "1 validation error detected: Value at 'assumeRolePolicyDocument' failed to satisfy constraint: Member must not be null",
  );
});
