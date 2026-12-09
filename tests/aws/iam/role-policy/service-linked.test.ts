import { expect, test } from "vitest";
import { AwsPreconditionError } from "../../../../blueprints/aws/iam/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  failure,
  iam,
  permissionsPolicy,
  serviceLinkedRole,
  unmodifiable,
} from "../helpers.ts";

const roleName = serviceLinkedRole();

test("PutRolePolicy and DeleteRolePolicy on a service-linked role are refused with UnmodifiableEntityException (400), and the role has no inline policy", async () => {
  const RoleName = roleName();
  const calls = [
    () =>
      iam.putRolePolicy({
        RoleName,
        PolicyName: "p",
        PolicyDocument: permissionsPolicy(),
      }),
    () => iam.deleteRolePolicy({ RoleName, PolicyName: "p" }),
  ];
  for (const call of calls) {
    expectError(await failure(call()), AwsPreconditionError, unmodifiable);
  }
  expect((await iam.listRolePolicies({ RoleName })).PolicyNames).toEqual([]);
});
