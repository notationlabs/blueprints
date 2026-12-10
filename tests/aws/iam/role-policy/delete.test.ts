import { expect, test } from "vitest";
import { failure, iam, permissionsPolicy, trustPolicy } from "../helpers.ts";
import {
  AwsNotFoundError,
  AwsPreconditionError,
} from "../../../../blueprints/aws/iam/index.ts";
import { expectError } from "../../../helpers.ts";
import { roles } from "./helpers.ts";

const createRole = roles();

const policyNotFound = (name: string) => ({
  kind: "not found",
  code: "NoSuchEntityException",
  status: 404,
  message: `The role policy with name ${name} cannot be found.`,
});

test("DeleteRolePolicy removes the policy at once: GetRolePolicy then gives NoSuchEntityException and ListRolePolicies no longer lists it", async () => {
  const role = await createRole("rp-delete");
  for (const PolicyName of ["gone", "kept"]) {
    await iam.putRolePolicy({
      RoleName: role,
      PolicyName,
      PolicyDocument: permissionsPolicy(),
    });
  }

  await iam.deleteRolePolicy({ RoleName: role, PolicyName: "gone" });

  expectError(
    await failure(iam.getRolePolicy({ RoleName: role, PolicyName: "gone" })),
    AwsNotFoundError,
    policyNotFound("gone"),
  );
  expect((await iam.listRolePolicies({ RoleName: role })).PolicyNames).toEqual([
    "kept",
  ]);
});

test("DeleteRolePolicy with the policy name in another letter case deletes the policy", async () => {
  const role = await createRole("rp-delete-case");
  await iam.putRolePolicy({
    RoleName: role,
    PolicyName: "Read",
    PolicyDocument: permissionsPolicy(),
  });

  await iam.deleteRolePolicy({ RoleName: role, PolicyName: "READ" });

  expect((await iam.listRolePolicies({ RoleName: role })).PolicyNames).toEqual(
    [],
  );
});
