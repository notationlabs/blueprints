import { expect, test } from "vitest";
import { AwsPreconditionError } from "../../../../blueprints/aws/iam/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  failure,
  iam,
  serviceLinkedRole,
  trustPolicy,
  unmodifiable,
} from "../helpers.ts";

const roleName = serviceLinkedRole();

test("UpdateAssumeRolePolicy, PutRolePermissionsBoundary, DeleteRolePermissionsBoundary and DeleteRole on a service-linked role are refused with UnmodifiableEntityException (400), and the role is unchanged", async () => {
  const RoleName = roleName();
  const before = (await iam.getRole({ RoleName })).Role;
  const calls = [
    () =>
      iam.updateAssumeRolePolicy({ RoleName, PolicyDocument: trustPolicy() }),
    () =>
      iam.putRolePermissionsBoundary({
        RoleName,
        PermissionsBoundary: "arn:aws:iam::aws:policy/ReadOnlyAccess",
      }),
    () => iam.deleteRolePermissionsBoundary({ RoleName }),
    () => iam.deleteRole({ RoleName }),
  ];
  for (const call of calls) {
    const error = await failure(call());
    expectError(error, AwsPreconditionError, unmodifiable);
    expect(error.message).toBe(
      `Cannot perform the operation on the protected role '${RoleName}' - this role is only modifiable by AWS`,
    );
  }
  expect((await iam.getRole({ RoleName })).Role).toEqual(before);
});

test("UpdateRole and UpdateRoleDescription change the description of a service-linked role", async () => {
  const RoleName = roleName();
  await iam.updateRole({ RoleName, Description: "by UpdateRole" });
  expect((await iam.getRole({ RoleName })).Role.Description).toBe(
    "by UpdateRole",
  );
  await iam.updateRoleDescription({
    RoleName,
    Description: "by UpdateRoleDescription",
  });
  expect((await iam.getRole({ RoleName })).Role.Description).toBe(
    "by UpdateRoleDescription",
  );
});
