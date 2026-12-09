import { afterAll, expect, test } from "vitest";
import { destroyRole, iam, roleName, trustPolicy } from "../helpers.ts";
import { uniquePath } from "./helpers-core.ts";

const names: string[] = [];
afterAll(async () => {
  for (const name of names) await destroyRole(name);
});

test("CreateDate is a Date, of the second of the create, and is the same in CreateRole, GetRole, ListRoles and UpdateRoleDescription", async () => {
  const path = uniquePath("dates");
  const name = roleName("dates");
  names.push(name);
  const before = Math.floor(Date.now() / 1000) * 1000;
  const created = await iam.createRole({
    RoleName: name,
    Path: path,
    AssumeRolePolicyDocument: trustPolicy(),
  });
  const after = Date.now();
  const date = created.Role.CreateDate;
  expect(date).toBeInstanceOf(Date);
  expect(date.getTime() % 1000).toBe(0);
  expect(date.getTime()).toBeGreaterThanOrEqual(before - 5000);
  expect(date.getTime()).toBeLessThanOrEqual(after + 5000);

  const { Role } = await iam.getRole({ RoleName: name });
  expect(Role.CreateDate).toEqual(date);
  const { Roles } = await iam.listRoles({ PathPrefix: path });
  expect(Roles.map((r) => r.CreateDate)).toEqual([date]);
  const described = await iam.updateRoleDescription({
    RoleName: name,
    Description: "dated",
  });
  expect(described.Role.CreateDate).toEqual(date);
});
