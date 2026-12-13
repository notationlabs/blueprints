import { setTimeout as sleep } from "node:timers/promises";
import { afterAll, expect, test } from "vitest";
import { decodePolicy, iam, trustPolicy } from "../helpers.ts";
import { roleTracker } from "./helpers-settings.ts";

const roles = roleTracker();
afterAll(() => roles.destroyRoles());

test("Arn, RoleId and CreateDate stay the same when UpdateRole, UpdateAssumeRolePolicy, the permissions boundary calls, TagRole and UntagRole change the role", async () => {
  const RoleName = await roles.create("immutable", { Path: "/bp/" });
  const read = async () => (await iam.getRole({ RoleName })).Role;
  const { Arn, RoleId, CreateDate } = await read();
  // GetRole can return the role as it was before a change for some seconds.
  const expectChanged = (changed: object) =>
    expect
      .poll(read, { timeout: 60_000, interval: 1000 })
      .toMatchObject({ Arn, RoleId, CreateDate, ...changed });
  // CreateDate has whole seconds.
  await sleep(1100);

  const settings = { Description: "changed", MaxSessionDuration: 7200 };
  await iam.updateRole({ RoleName, ...settings });
  await expectChanged(settings);

  const PolicyDocument = trustPolicy("ec2.amazonaws.com");
  await iam.updateAssumeRolePolicy({ RoleName, PolicyDocument });
  await expect
    .poll(async () => decodePolicy((await read()).AssumeRolePolicyDocument!), {
      timeout: 60_000,
      interval: 1000,
    })
    .toEqual(JSON.parse(PolicyDocument));
  await expectChanged(settings);

  const PermissionsBoundary = "arn:aws:iam::aws:policy/ReadOnlyAccess";
  await iam.putRolePermissionsBoundary({ RoleName, PermissionsBoundary });
  await expectChanged({
    PermissionsBoundary: { PermissionsBoundaryArn: PermissionsBoundary },
  });
  await iam.deleteRolePermissionsBoundary({ RoleName });
  await expectChanged(settings);

  await iam.tagRole({ RoleName, Tags: [{ Key: "a", Value: "1" }] });
  await expectChanged({ Tags: [{ Key: "a", Value: "1" }] });
  await iam.untagRole({ RoleName, TagKeys: ["a"] });
  await expectChanged(settings);
});
