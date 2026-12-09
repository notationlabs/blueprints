import { afterAll, expect, test } from "vitest";
import {
  destroyRole,
  failure,
  iam,
  permissionsPolicy,
  roleName,
  sdk,
  trustPolicy,
} from "../helpers.ts";
import {
  AwsNotFoundError,
  AwsPreconditionError,
} from "../../../../blueprints/aws/iam/index.ts";
import { expectError } from "../../../helpers.ts";
import { notFound, uniquePath } from "./helpers-core.ts";

const names: string[] = [];
const profiles: string[] = [];
// Deleting a role takes several calls, so deleting many takes longer than a
// hook's default timeout.
afterAll(async () => {
  // destroyRole first removes the role from its instance profiles.
  for (const name of names) await destroyRole(name);
  for (const name of profiles) {
    await sdk.deleteInstanceProfile({ InstanceProfileName: name });
  }
}, 120_000);

const create = (name: string, Path?: string) =>
  iam.createRole({
    RoleName: name,
    Path,
    AssumeRolePolicyDocument: trustPolicy(),
  });

function conflict(message: string) {
  return {
    kind: "refused",
    code: "DeleteConflictException",
    status: 409,
    message,
  };
}

test("the name of a deleted role can be created again at once, with a new RoleId and the same ARN", async () => {
  const name = roleName("delete");
  names.push(name);
  const path = uniquePath("delete");
  const first = await create(name, path);
  await iam.deleteRole({ RoleName: name });

  const second = await create(name, path);
  expect(second.Role!.RoleId).not.toBe(first.Role!.RoleId);
  expect(second.Role!.Arn).toBe(first.Role!.Arn);
  expect((await iam.getRole({ RoleName: name })).Role!.RoleId).toBe(
    second.Role!.RoleId,
  );
});

test("DeleteRole of a role with an inline policy is refused with DeleteConflictException 409 'Cannot delete entity, must delete policies first.', and the role still exists", async () => {
  const name = roleName("delete-inline");
  names.push(name);
  const { Role } = await create(name);
  await iam.putRolePolicy({
    RoleName: name,
    PolicyName: "inline",
    PolicyDocument: permissionsPolicy(),
  });

  expectError(
    await failure(iam.deleteRole({ RoleName: name })),
    AwsPreconditionError,
    conflict("Cannot delete entity, must delete policies first."),
  );
  expect((await iam.getRole({ RoleName: name })).Role!.RoleId).toBe(
    Role!.RoleId,
  );

  // Without the policy, the role can be deleted.
  await iam.deleteRolePolicy({ RoleName: name, PolicyName: "inline" });
  await iam.deleteRole({ RoleName: name });
});

test("DeleteRole of a role with an attached managed policy is refused with DeleteConflictException 409 'Cannot delete entity, must detach all policies first.', and the role still exists", async () => {
  const name = roleName("delete-managed");
  names.push(name);
  const { Role } = await create(name);
  const PolicyArn = "arn:aws:iam::aws:policy/ReadOnlyAccess";
  await iam.attachRolePolicy({ RoleName: name, PolicyArn });

  expectError(
    await failure(iam.deleteRole({ RoleName: name })),
    AwsPreconditionError,
    conflict("Cannot delete entity, must detach all policies first."),
  );
  expect((await iam.getRole({ RoleName: name })).Role!.RoleId).toBe(
    Role!.RoleId,
  );

  await iam.detachRolePolicy({ RoleName: name, PolicyArn });
  await iam.deleteRole({ RoleName: name });
});

test("DeleteRole of a role in an instance profile is refused with DeleteConflictException 409 'Cannot delete entity, must remove roles from instance profile first.', and the role still exists", async () => {
  const name = roleName("delete-profile");
  names.push(name);
  const { Role } = await create(name);
  const profile = roleName("delete-profile");
  await sdk.createInstanceProfile({ InstanceProfileName: profile });
  profiles.push(profile);
  await sdk.addRoleToInstanceProfile({
    InstanceProfileName: profile,
    RoleName: name,
  });

  expectError(
    await failure(iam.deleteRole({ RoleName: name })),
    AwsPreconditionError,
    conflict(
      "Cannot delete entity, must remove roles from instance profile first.",
    ),
  );
  expect((await iam.getRole({ RoleName: name })).Role!.RoleId).toBe(
    Role!.RoleId,
  );
});

test("DeleteRole deletes a role that has tags and a permissions boundary, without removing them first", async () => {
  const name = roleName("delete-tagged");
  names.push(name);
  await iam.createRole({
    RoleName: name,
    AssumeRolePolicyDocument: trustPolicy(),
    PermissionsBoundary: "arn:aws:iam::aws:policy/ReadOnlyAccess",
    Tags: [{ Key: "a", Value: "1" }],
  });
  const { Role } = await iam.getRole({ RoleName: name });
  expect(Role!.Tags).toEqual([{ Key: "a", Value: "1" }]);
  expect(Role!.PermissionsBoundary).toBeDefined();

  await iam.deleteRole({ RoleName: name });
  expectError(
    await failure(iam.getRole({ RoleName: name })),
    AwsNotFoundError,
    notFound(name),
  );
});
