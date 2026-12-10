import { expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/iam/index.ts";
import { expectError } from "../../../helpers.ts";
import { failure, iam } from "../helpers.ts";
import { attached, hex, readOnly, resources } from "./helpers.ts";

const { createRole, missingRole } = resources();

const policyNotFound = {
  kind: "invalid input",
  code: "NoSuchEntityException",
  status: 404,
  message: "Policy {PolicyArn} does not exist or is not attachable.",
};

// AttachRolePolicy names the role that the attachment is made to, so a
// missing role is a value in the request rather than a missing attachment.
const roleNotFound = {
  kind: "invalid input",
  code: "NoSuchEntityException",
  status: 404,
  message: "The role with name {RoleName} cannot be found.",
};

const invalidArn = {
  kind: "invalid input",
  code: "ValidationError",
  status: 400,
  message: "ARN {PolicyArn} is not valid.",
};

test("attaching a customer managed policy ARN or an AWS managed policy ARN that doesn't exist is NoSuchEntityException 404 'Policy {arn} does not exist or is not attachable.', of kind invalid input, and attaches nothing", async () => {
  const role = await createRole("rpa-missing-policy");
  const customer = `arn:aws:iam::${role.account}:policy/bp-missing-${hex()}`;
  const aws = `arn:aws:iam::aws:policy/BpMissing${hex()}`;

  for (const PolicyArn of [customer, aws]) {
    const error = await failure(
      iam.attachRolePolicy({ RoleName: role.name, PolicyArn }),
    );
    expectError(error, AwsInvalidInputError, policyNotFound);
    expect(error.message).toBe(
      `Policy ${PolicyArn} does not exist or is not attachable.`,
    );
  }
  expect(await attached(role.name)).toEqual([]);
});

test("attaching a policy ARN that isn't an ARN, or the ARN of a role, is ValidationError 400 'ARN {arn} is not valid.', and attaches nothing", async () => {
  const role = await createRole("rpa-malformed");

  for (const PolicyArn of ["not-an-arn-xxxxxxxxxxxx", role.arn]) {
    const error = await failure(
      iam.attachRolePolicy({ RoleName: role.name, PolicyArn }),
    );
    expect(error.message).toBe(`ARN ${PolicyArn} is not valid.`);
    expectError(error, AwsInvalidInputError, invalidArn);
  }
  expect(await attached(role.name)).toEqual([]);
});

test("attaching a policy ARN shorter than 20 characters is ValidationError 400 for the length constraint, and attaches nothing", async () => {
  const role = await createRole("rpa-short-arn");

  const error = await failure(
    iam.attachRolePolicy({ RoleName: role.name, PolicyArn: "arn:short" }),
  );
  expect(await attached(role.name)).toEqual([]);
  expectError(error, AwsInvalidInputError, {
    kind: "invalid input",
    code: "ValidationError",
    status: 400,
    message:
      "1 validation error detected: Value at 'policyArn' failed to satisfy constraint: Member must have length greater than or equal to 20",
  });
});

test("attaching an AWS service-linked role policy is PolicyNotAttachableException 400 'Cannot attach AWS reserved policy to an IAM role.', and attaches nothing", async () => {
  const role = await createRole("rpa-reserved");

  expectError(
    await failure(
      iam.attachRolePolicy({
        RoleName: role.name,
        PolicyArn:
          "arn:aws:iam::aws:policy/aws-service-role/AWSSupportServiceRolePolicy",
      }),
    ),
    AwsInvalidInputError,
    {
      kind: "invalid input",
      code: "PolicyNotAttachableException",
      status: 400,
      message: "Cannot attach AWS reserved policy to an IAM role.",
    },
  );
  expect(await attached(role.name)).toEqual([]);
});

test("attaching a policy to a role that doesn't exist is NoSuchEntityException 404 'The role with name {name} cannot be found.', also when the policy doesn't exist either", async () => {
  const name = missingRole("rpa-no-role");

  for (const PolicyArn of [
    readOnly,
    `arn:aws:iam::aws:policy/BpMissing${hex()}`,
  ]) {
    const error = await failure(
      iam.attachRolePolicy({ RoleName: name, PolicyArn }),
    );
    expectError(error, AwsInvalidInputError, roleNotFound);
    expect(error.message).toBe(`The role with name ${name} cannot be found.`);
  }
});
