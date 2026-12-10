import { expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsNotFoundError,
} from "../../../../blueprints/aws/iam/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  destroyRole,
  failure,
  iam,
  sdk,
  trustPolicy,
  withoutMetadata,
} from "../helpers.ts";
import { attached, lambdaBasic, readOnly, resources } from "./helpers.ts";

const { createRole, createPolicy, missingRole } = resources();

const notAttached = {
  kind: "not found",
  code: "NoSuchEntityException",
  status: 404,
  message: "Policy {PolicyArn} was not found.",
};

test("DetachRolePolicy removes the attachment at once and leaves the role's other attachments; detaching it again is NoSuchEntityException 404 'Policy {arn} was not found.'", async () => {
  const role = await createRole("rpa-detach");
  await iam.attachRolePolicy({ RoleName: role.name, PolicyArn: lambdaBasic });
  await iam.attachRolePolicy({ RoleName: role.name, PolicyArn: readOnly });

  const output = await iam.detachRolePolicy({
    RoleName: role.name,
    PolicyArn: lambdaBasic,
  });
  expect(withoutMetadata(output)).toEqual({});
  expect(await attached(role.name)).toEqual([readOnly]);

  const error = await failure(
    iam.detachRolePolicy({ RoleName: role.name, PolicyArn: lambdaBasic }),
  );
  expectError(error, AwsNotFoundError, notAttached);
  expect(error.message).toBe(`Policy ${lambdaBasic} was not found.`);
});

test("detaching from a role that doesn't exist is NoSuchEntityException 404 'The role with name {name} cannot be found.'", async () => {
  const name = missingRole("rpa-detach-no-role");

  const error = await failure(
    iam.detachRolePolicy({ RoleName: name, PolicyArn: readOnly }),
  );
  expectError(error, AwsNotFoundError, {
    kind: "not found",
    code: "NoSuchEntityException",
    status: 404,
    message: "The role with name {RoleName} cannot be found.",
  });
  expect(error.message).toBe(`The role with name ${name} cannot be found.`);
});

test("detaching a policy ARN that isn't an ARN is ValidationError 400 'Invalid ARN:  Could not be parsed!'", async () => {
  const role = await createRole("rpa-detach-malformed");

  expectError(
    await failure(
      iam.detachRolePolicy({
        RoleName: role.name,
        PolicyArn: "not-an-arn-xxxxxxxxxxxx",
      }),
    ),
    AwsInvalidInputError,
    {
      kind: "invalid input",
      code: "ValidationError",
      status: 400,
      message: "Invalid ARN:  Could not be parsed!",
    },
  );
});

test("deleting a customer managed policy that is attached to a role is refused with DeleteConflict 409, and after detaching it the policy can be deleted", async () => {
  const role = await createRole("rpa-delete-policy");
  const PolicyArn = await createPolicy("rpa-policy");
  await iam.attachRolePolicy({ RoleName: role.name, PolicyArn });

  const error = await sdk.deletePolicy({ PolicyArn }).then(
    () => undefined,
    (error: unknown) => error,
  );
  expect(error).toMatchObject({
    name: "DeleteConflictException",
    message: "Cannot delete a policy attached to entities.",
    $metadata: { httpStatusCode: 409 },
  });
  expect(await attached(role.name)).toEqual([PolicyArn]);

  await iam.detachRolePolicy({ RoleName: role.name, PolicyArn });
  await sdk.deletePolicy({ PolicyArn });
  await expect(sdk.getPolicy({ PolicyArn })).rejects.toMatchObject({
    name: "NoSuchEntityException",
  });
});
