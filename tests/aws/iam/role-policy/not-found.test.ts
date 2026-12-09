import { test } from "vitest";
import { failure, iam, permissionsPolicy, roleName } from "../helpers.ts";
import {
  AwsInvalidInputError,
  AwsNotFoundError,
} from "../../../../blueprints/aws/iam/index.ts";
import { expectError } from "../../../helpers.ts";
import { roles } from "./helpers.ts";

const createRole = roles();

const notFound = (message: string) => ({
  kind: "not found",
  code: "NoSuchEntityException",
  status: 404,
  message,
});

test("PutRolePolicy on a missing role gives NoSuchEntityException 404 'The role with name {RoleName} cannot be found.'", async () => {
  // A name that no role has: it is never created.
  const role = roleName("rp-missing");
  // PutRolePolicy names the role that the policy is put on, so a missing role
  // is a value in the request rather than a missing policy.
  expectError(
    await failure(
      iam.putRolePolicy({
        RoleName: role,
        PolicyName: "p",
        PolicyDocument: permissionsPolicy(),
      }),
    ),
    AwsInvalidInputError,
    {
      ...notFound(`The role with name ${role} cannot be found.`),
      kind: "invalid input",
    },
  );
});

test("GetRolePolicy, DeleteRolePolicy and ListRolePolicies on a missing role give NoSuchEntityException 404 'The role with name {RoleName} cannot be found.'", async () => {
  // A name that no role has: it is never created.
  const role = roleName("rp-missing");
  const message = `The role with name ${role} cannot be found.`;
  const calls = [
    () => iam.getRolePolicy({ RoleName: role, PolicyName: "p" }),
    () => iam.deleteRolePolicy({ RoleName: role, PolicyName: "p" }),
    () => iam.listRolePolicies({ RoleName: role }),
  ];
  for (const call of calls) {
    expectError(await failure(call()), AwsNotFoundError, notFound(message));
  }
});

test("GetRolePolicy and DeleteRolePolicy of a missing policy of an existing role give NoSuchEntityException 404 'The role policy with name {PolicyName} cannot be found.'", async () => {
  const role = await createRole("rp-policy-missing");
  const message = "The role policy with name missing cannot be found.";
  expectError(
    await failure(iam.getRolePolicy({ RoleName: role, PolicyName: "missing" })),
    AwsNotFoundError,
    notFound(message),
  );
  expectError(
    await failure(
      iam.deleteRolePolicy({ RoleName: role, PolicyName: "missing" }),
    ),
    AwsNotFoundError,
    notFound(message),
  );
});
