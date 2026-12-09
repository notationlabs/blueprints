import { expect, test } from "vitest";
import { AwsPreconditionError } from "../../../../blueprints/aws/iam/index.ts";
import { expectError } from "../../../helpers.ts";
import { failure, iam, serviceLinkedRole, unmodifiable } from "../helpers.ts";
import { attached, readOnly } from "./helpers.ts";

const roleName = serviceLinkedRole();

test("AttachRolePolicy and DetachRolePolicy on a service-linked role are refused with UnmodifiableEntityException (400), and the role's attachments are unchanged", async () => {
  const RoleName = roleName();
  // IAM attaches the service's own policy to the role, so the detach names a
  // policy that the role has.
  const before = await attached(RoleName);
  expect(before.length).toBeGreaterThan(0);
  const calls = [
    () => iam.attachRolePolicy({ RoleName, PolicyArn: readOnly }),
    () => iam.detachRolePolicy({ RoleName, PolicyArn: before[0]! }),
  ];
  for (const call of calls) {
    expectError(await failure(call()), AwsPreconditionError, unmodifiable);
  }
  expect(await attached(RoleName)).toEqual(before);
});
