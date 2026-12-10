import { test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/iam/index.ts";
import { expectError } from "../../../helpers.ts";
import { failure, iam } from "../helpers.ts";
import { readOnly } from "./helpers.ts";

// No role is created: no role can have these names.
const invalid = (message: string) => ({
  kind: "invalid input",
  code: "ValidationError",
  status: 400,
  message,
});

const calls = (RoleName: string) => [
  () => iam.attachRolePolicy({ RoleName, PolicyArn: readOnly }),
  () => iam.detachRolePolicy({ RoleName, PolicyArn: readOnly }),
  () => iam.listAttachedRolePolicies({ RoleName }),
];

test("AttachRolePolicy, DetachRolePolicy and ListAttachedRolePolicies refuse a role name with a space or a / with ValidationError (400) of the characters", async () => {
  for (const RoleName of ["bp bad name", "bp/bad"]) {
    for (const call of calls(RoleName)) {
      expectError(
        await failure(call()),
        AwsInvalidInputError,
        invalid(
          "The specified value for roleName is invalid. It must contain only alphanumeric characters and/or the following: +=,.@_-",
        ),
      );
    }
  }
});

test("AttachRolePolicy, DetachRolePolicy and ListAttachedRolePolicies refuse a role name of 65 characters with ValidationError (400) of the length", async () => {
  for (const call of calls("a".repeat(65))) {
    expectError(
      await failure(call()),
      AwsInvalidInputError,
      invalid(
        "1 validation error detected: Value at 'roleName' failed to satisfy constraint: Member must have length less than or equal to 64",
      ),
    );
  }
});
