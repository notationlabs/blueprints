import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsPreconditionError,
} from "../../../../blueprints/aws/iam/index.ts";
import {
  failure,
  iam,
  permissionsPolicy,
  sdk,
  trustPolicy,
} from "../helpers.ts";
import {
  accountId,
  expectAnswer,
  roleExists,
  roleTracker,
  validationError,
} from "./helpers-settings.ts";

const roles = roleTracker();
const policies: string[] = [];
let account: string;
beforeAll(async () => {
  account = await accountId();
});
afterAll(async () => {
  await roles.destroyRoles();
  for (const PolicyArn of policies) {
    await sdk.deletePolicy({ PolicyArn }).catch((error) => {
      if (error.name !== "NoSuchEntityException") throw error;
    });
  }
});

const readOnly = "arn:aws:iam::aws:policy/ReadOnlyAccess";
const viewOnly = "arn:aws:iam::aws:policy/job-function/ViewOnlyAccess";
const serviceRolePolicy =
  "arn:aws:iam::aws:policy/aws-service-role/AWSSupportServiceRolePolicy";
const missingArn = () => `arn:aws:iam::${account}:policy/bp-missing-xyz`;

async function boundaryOf(name: string) {
  return (await iam.getRole({ RoleName: name })).Role.PermissionsBoundary;
}

async function customerPolicy(): Promise<string> {
  const { Policy } = await sdk.createPolicy({
    PolicyName: `bp-boundary-${randomBytes(4).toString("hex")}`,
    PolicyDocument: permissionsPolicy(),
  });
  policies.push(Policy!.Arn!);
  return Policy!.Arn!;
}

// The answer for a boundary ARN that names no managed policy. Its kind is
// invalid input, as the role, the call's resource, exists.
const scopeMissing = {
  kind: "invalid input",
  code: "NoSuchEntityException",
  status: 404,
  message:
    "Scope ARN: {PermissionsBoundaryArn} does not exist or is not attachable.",
};
const unparsable = validationError("Invalid ARN:  Could not be parsed!");

test("a boundary given to CreateRole, changed by PutRolePermissionsBoundary and removed by DeleteRolePermissionsBoundary is shown by the next GetRole each time, with PermissionsBoundaryType 'Policy'", async () => {
  const name = await roles.create("boundary-cycle", {
    PermissionsBoundary: readOnly,
  });
  expect(await boundaryOf(name)).toEqual({
    PermissionsBoundaryType: "Policy",
    PermissionsBoundaryArn: readOnly,
  });
  await iam.putRolePermissionsBoundary({
    RoleName: name,
    PermissionsBoundary: viewOnly,
  });
  expect(await boundaryOf(name)).toEqual({
    PermissionsBoundaryType: "Policy",
    PermissionsBoundaryArn: viewOnly,
  });
  await iam.deleteRolePermissionsBoundary({ RoleName: name });
  expect((await iam.getRole({ RoleName: name })).Role).not.toHaveProperty(
    "PermissionsBoundary",
  );
});

test("PutRolePermissionsBoundary sets a boundary on a role that has none", async () => {
  const name = await roles.create("boundary-put");
  expect((await iam.getRole({ RoleName: name })).Role).not.toHaveProperty(
    "PermissionsBoundary",
  );
  await iam.putRolePermissionsBoundary({
    RoleName: name,
    PermissionsBoundary: readOnly,
  });
  expect(await boundaryOf(name)).toEqual({
    PermissionsBoundaryType: "Policy",
    PermissionsBoundaryArn: readOnly,
  });
});

test("DeleteRolePermissionsBoundary on a role without a boundary is refused with NoSuchEntityException (404) 'Principal {role id} does not have scope'", async () => {
  const name = await roles.create("boundary-none");
  const { RoleId } = (await iam.getRole({ RoleName: name })).Role;
  const error = await failure(
    iam.deleteRolePermissionsBoundary({ RoleName: name }),
  );
  expectAnswer(error, AwsPreconditionError, {
    kind: "refused",
    code: "NoSuchEntityException",
    status: 404,
    message: "Principal {RoleId} does not have scope",
  });
  expect(error.message).toBe(`Principal ${RoleId} does not have scope`);
});

test("CreateRole refuses a boundary ARN that names no policy with NoSuchEntityException (404) 'Scope ARN: ... does not exist or is not attachable.', and creates no role", async () => {
  const name = roles.name("boundary-missing");
  const error = await failure(
    iam.createRole({
      RoleName: name,
      AssumeRolePolicyDocument: trustPolicy(),
      PermissionsBoundary: missingArn(),
    }),
  );
  expect(error.message).toBe(
    `Scope ARN: ${missingArn()} does not exist or is not attachable.`,
  );
  expect(await roleExists(name)).toBe(false);
  expectAnswer(error, AwsInvalidInputError, scopeMissing);
});

test("PutRolePermissionsBoundary refuses a boundary ARN that names no policy with NoSuchEntityException (404) 'Scope ARN: ... does not exist or is not attachable.', and keeps the boundary", async () => {
  const name = await roles.create("boundary-missing-put", {
    PermissionsBoundary: readOnly,
  });
  const error = await failure(
    iam.putRolePermissionsBoundary({
      RoleName: name,
      PermissionsBoundary: missingArn(),
    }),
  );
  expect(error.message).toBe(
    `Scope ARN: ${missingArn()} does not exist or is not attachable.`,
  );
  expect((await boundaryOf(name))?.PermissionsBoundaryArn).toBe(readOnly);
  expectAnswer(error, AwsInvalidInputError, scopeMissing);
});

test("CreateRole refuses a boundary that isn't an ARN with ValidationError (400) 'Invalid ARN:  Could not be parsed!', and creates no role", async () => {
  const name = roles.name("boundary-malformed");
  const error = await failure(
    iam.createRole({
      RoleName: name,
      AssumeRolePolicyDocument: trustPolicy(),
      PermissionsBoundary: "not-an-arn-at-all-xxxxx",
    }),
  );
  expect(await roleExists(name)).toBe(false);
  expectAnswer(error, AwsInvalidInputError, unparsable);
});

test("PutRolePermissionsBoundary refuses a boundary that isn't an ARN with ValidationError (400) 'Invalid ARN:  Could not be parsed!'", async () => {
  const name = await roles.create("boundary-malformed-put");
  expectAnswer(
    await failure(
      iam.putRolePermissionsBoundary({
        RoleName: name,
        PermissionsBoundary: "not-an-arn-at-all-xxxxx",
      }),
    ),
    AwsInvalidInputError,
    unparsable,
  );
});

test("PutRolePermissionsBoundary refuses a boundary shorter than 20 characters with ValidationError (400)", async () => {
  const name = await roles.create("boundary-short-put");
  expectAnswer(
    await failure(
      iam.putRolePermissionsBoundary({
        RoleName: name,
        PermissionsBoundary: "arn:aws:iam::aws:x",
      }),
    ),
    AwsInvalidInputError,
    validationError(
      "1 validation error detected: Value at 'permissionsBoundary' failed to satisfy constraint: Member must have length greater than or equal to 20",
    ),
  );
});

test("PutRolePermissionsBoundary refuses the ARN of a role, which isn't a policy, with InvalidInputException (400) 'ARN ... is not valid.'", async () => {
  const name = await roles.create("boundary-role-arn");
  const arn = `arn:aws:iam::${account}:role/${name}`;
  const error = await failure(
    iam.putRolePermissionsBoundary({
      RoleName: name,
      PermissionsBoundary: arn,
    }),
  );
  expectAnswer(error, AwsInvalidInputError, {
    kind: "invalid input",
    code: "InvalidInputException",
    status: 400,
    message: "ARN {arn} is not valid.",
  });
  expect(error.message).toBe(`ARN ${arn} is not valid.`);
});

test("PutRolePermissionsBoundary refuses an AWS service-role policy with PolicyNotAttachableException (400) 'Cannot attach AWS reserved policy to an IAM role.'", async () => {
  const name = await roles.create("boundary-service-put");
  expectAnswer(
    await failure(
      iam.putRolePermissionsBoundary({
        RoleName: name,
        PermissionsBoundary: serviceRolePolicy,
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
  expect((await iam.getRole({ RoleName: name })).Role).not.toHaveProperty(
    "PermissionsBoundary",
  );
});

test("CreateRole accepts an AWS service-role policy as the boundary, which PutRolePermissionsBoundary refuses", async () => {
  const name = await roles.create("boundary-service-create", {
    PermissionsBoundary: serviceRolePolicy,
  });
  expect(await boundaryOf(name)).toEqual({
    PermissionsBoundaryType: "Policy",
    PermissionsBoundaryArn: serviceRolePolicy,
  });
});

test("a customer managed policy works as a boundary, and DeletePolicy refuses to delete it while it is a role's boundary with DeleteConflictException (409)", async () => {
  const arn = await customerPolicy();
  const name = await roles.create("boundary-customer", {
    PermissionsBoundary: arn,
  });
  expect(await boundaryOf(name)).toEqual({
    PermissionsBoundaryType: "Policy",
    PermissionsBoundaryArn: arn,
  });
  const { Policy } = await sdk.getPolicy({ PolicyArn: arn });
  expect(Policy).toMatchObject({
    AttachmentCount: 0,
    PermissionsBoundaryUsageCount: 1,
  });
  const refused = await sdk.deletePolicy({ PolicyArn: arn }).then(
    () => undefined,
    (error) => error,
  );
  expect({
    name: refused?.name,
    status: refused?.$metadata?.httpStatusCode,
    message: refused?.message,
  }).toEqual({
    name: "DeleteConflictException",
    status: 409,
    message: "Cannot delete a policy attached to entities.",
  });
  expect((await boundaryOf(name))?.PermissionsBoundaryArn).toBe(arn);
  // Removing the boundary releases the policy.
  await iam.deleteRolePermissionsBoundary({ RoleName: name });
  await sdk.deletePolicy({ PolicyArn: arn });
});
