import { afterAll, expect, test } from "vitest";
import {
  destroyRole,
  failure,
  iam,
  roleName,
  trustPolicy,
} from "../helpers.ts";
import { AwsNotFoundError } from "../../../../blueprints/aws/iam/index.ts";
import { expectError } from "../../../helpers.ts";
import { notFound, uniquePath } from "./helpers-core.ts";

const names: string[] = [];
// Deleting a role takes several calls, so deleting many takes longer than a
// hook's default timeout.
afterAll(async () => {
  for (const name of names) await destroyRole(name);
}, 120_000);

test("in 5 rounds, GetRole and ListRoles return a role at once after CreateRole, and don't at once after DeleteRole", async () => {
  for (let round = 0; round < 5; round++) {
    const name = roleName("read-lag");
    names.push(name);
    const path = uniquePath("read-lag");
    const { Role } = await iam.createRole({
      RoleName: name,
      Path: path,
      AssumeRolePolicyDocument: trustPolicy(),
    });

    expect((await iam.getRole({ RoleName: name })).Role!.RoleId).toBe(
      Role!.RoleId,
    );
    const listed = await iam.listRoles({ PathPrefix: path });
    expect(listed.Roles!.map((role) => role.RoleId)).toEqual([Role!.RoleId]);

    await iam.deleteRole({ RoleName: name });

    expectError(
      await failure(iam.getRole({ RoleName: name })),
      AwsNotFoundError,
      notFound(name),
    );
    expect((await iam.listRoles({ PathPrefix: path })).Roles).toEqual([]);
  }
});
