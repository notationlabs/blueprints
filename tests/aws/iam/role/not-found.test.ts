import { expect, test } from "vitest";
import { failure, iam, roleName, trustPolicy } from "../helpers.ts";
import { AwsNotFoundError } from "../../../../blueprints/aws/iam/index.ts";
import { expectError } from "../../../helpers.ts";

// No role is created: the name of each call is one that no run uses.
const entry = {
  kind: "not found",
  code: "NoSuchEntityException",
  status: 404,
  message: "The role with name {RoleName} cannot be found.",
};

const boundary = "arn:aws:iam::aws:policy/ReadOnlyAccess";

const calls: Record<string, (RoleName: string) => Promise<unknown>> = {
  GetRole: (RoleName) => iam.getRole({ RoleName }),
  UpdateRole: (RoleName) => iam.updateRole({ RoleName, Description: "x" }),
  UpdateRoleDescription: (RoleName) =>
    iam.updateRoleDescription({ RoleName, Description: "x" }),
  UpdateAssumeRolePolicy: (RoleName) =>
    iam.updateAssumeRolePolicy({ RoleName, PolicyDocument: trustPolicy() }),
  PutRolePermissionsBoundary: (RoleName) =>
    iam.putRolePermissionsBoundary({ RoleName, PermissionsBoundary: boundary }),
  DeleteRolePermissionsBoundary: (RoleName) =>
    iam.deleteRolePermissionsBoundary({ RoleName }),
  TagRole: (RoleName) =>
    iam.tagRole({ RoleName, Tags: [{ Key: "a", Value: "1" }] }),
  UntagRole: (RoleName) => iam.untagRole({ RoleName, TagKeys: ["a"] }),
  ListRoleTags: (RoleName) => iam.listRoleTags({ RoleName }),
  DeleteRole: (RoleName) => iam.deleteRole({ RoleName }),
};

// The blueprint cites each test by its name, so each call has a test whose
// name is written out.
async function refusesMissingRole(call: keyof typeof calls) {
  const name = roleName("not-found");
  const error = await failure(calls[call](name));
  expectError(error, AwsNotFoundError, entry);
  expect(error.message).toBe(`The role with name ${name} cannot be found.`);
  expect(error.call).toBe(call);
}

test("GetRole of a role that doesn't exist is refused with NoSuchEntityException 404 'The role with name {RoleName} cannot be found.'", () =>
  refusesMissingRole("GetRole"));
test("UpdateRole of a role that doesn't exist is refused with NoSuchEntityException 404 'The role with name {RoleName} cannot be found.'", () =>
  refusesMissingRole("UpdateRole"));
test("UpdateRoleDescription of a role that doesn't exist is refused with NoSuchEntityException 404 'The role with name {RoleName} cannot be found.'", () =>
  refusesMissingRole("UpdateRoleDescription"));
test("UpdateAssumeRolePolicy of a role that doesn't exist is refused with NoSuchEntityException 404 'The role with name {RoleName} cannot be found.'", () =>
  refusesMissingRole("UpdateAssumeRolePolicy"));
test("PutRolePermissionsBoundary of a role that doesn't exist is refused with NoSuchEntityException 404 'The role with name {RoleName} cannot be found.'", () =>
  refusesMissingRole("PutRolePermissionsBoundary"));
test("DeleteRolePermissionsBoundary of a role that doesn't exist is refused with NoSuchEntityException 404 'The role with name {RoleName} cannot be found.'", () =>
  refusesMissingRole("DeleteRolePermissionsBoundary"));
test("TagRole of a role that doesn't exist is refused with NoSuchEntityException 404 'The role with name {RoleName} cannot be found.'", () =>
  refusesMissingRole("TagRole"));
test("UntagRole of a role that doesn't exist is refused with NoSuchEntityException 404 'The role with name {RoleName} cannot be found.'", () =>
  refusesMissingRole("UntagRole"));
test("ListRoleTags of a role that doesn't exist is refused with NoSuchEntityException 404 'The role with name {RoleName} cannot be found.'", () =>
  refusesMissingRole("ListRoleTags"));
test("DeleteRole of a role that doesn't exist is refused with NoSuchEntityException 404 'The role with name {RoleName} cannot be found.'", () =>
  refusesMissingRole("DeleteRole"));
