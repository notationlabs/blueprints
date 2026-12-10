import { afterAll, expect, test } from "vitest";
import {
  destroyRole,
  iam,
  roleName,
  trustPolicy,
  withoutMetadata,
} from "../helpers.ts";
import { keys, uniquePath } from "./helpers-core.ts";

const names: string[] = [];
// Deleting a role takes several calls, so deleting many takes longer than a
// hook's default timeout.
afterAll(async () => {
  for (const name of names) await destroyRole(name);
}, 120_000);

test("ListRoles with MaxItems 1 returns one role a page, with IsTruncated true and a Marker until the last page, which has IsTruncated false and no Marker", async () => {
  const path = uniquePath("list");
  const created: string[] = [];
  for (const label of ["list-c", "list-a", "list-b"]) {
    const name = roleName(label);
    names.push(name);
    created.push(name);
    await iam.createRole({
      RoleName: name,
      Path: path,
      AssumeRolePolicyDocument: trustPolicy(),
    });
  }

  const pages = [];
  let Marker: string | undefined;
  do {
    const page = withoutMetadata(
      await iam.listRoles({ PathPrefix: path, MaxItems: 1, Marker }),
    );
    pages.push(page);
    Marker = page.Marker;
  } while (Marker !== undefined && pages.length < 10);

  expect(pages).toHaveLength(3);
  for (const page of pages.slice(0, 2)) {
    expect(keys(page)).toEqual(["IsTruncated", "Marker", "Roles"]);
    expect(page.IsTruncated).toBe(true);
    expect(page.Marker).toEqual(expect.any(String));
    expect(page.Roles).toHaveLength(1);
  }
  expect(keys(pages[2]!)).toEqual(["IsTruncated", "Roles"]);
  expect(pages[2]!.IsTruncated).toBe(false);
  expect(pages[2]!.Roles).toHaveLength(1);

  const listed = pages.flatMap((page) => page.Roles!.map((r) => r.RoleName));
  expect([...listed].sort()).toEqual([...created].sort());
});

test("ListRoles returns the roles in the order of their names, compared without letter case, not in the order of their creation", async () => {
  const path = uniquePath("list-order");
  const created: string[] = [];
  // In byte order, B and D come before a.
  for (const label of ["order-c", "order-a", "order-D", "order-B", "order-b"]) {
    const name = roleName(label);
    names.push(name);
    created.push(name);
    await iam.createRole({
      RoleName: name,
      Path: path,
      AssumeRolePolicyDocument: trustPolicy(),
    });
  }
  const { Roles } = await iam.listRoles({ PathPrefix: path });
  const listed = Roles!.map((role) => role.RoleName);
  const byName = [...created].sort((a, b) => {
    const [x, y] = [a.toLowerCase(), b.toLowerCase()];
    return x < y ? -1 : x > y ? 1 : 0;
  });
  expect(listed).toEqual(byName);
  expect(listed).not.toEqual(created);
  expect(listed).not.toEqual([...created].sort());
});

test("a ListRoles entry has Arn, AssumeRolePolicyDocument, CreateDate, Description, MaxSessionDuration, MaxSigninSessionDuration, Path, RoleId and RoleName, and not Tags, PermissionsBoundary or RoleLastUsed, which GetRole returns", async () => {
  const path = uniquePath("list-members");
  const name = roleName("list-members");
  names.push(name);
  await iam.createRole({
    RoleName: name,
    Path: path,
    AssumeRolePolicyDocument: trustPolicy(),
    Description: "A description",
    MaxSessionDuration: 7200,
    MaxSigninSessionDuration: 10800,
    PermissionsBoundary: "arn:aws:iam::aws:policy/ReadOnlyAccess",
    Tags: [{ Key: "a", Value: "1" }],
  });
  const { Roles } = await iam.listRoles({ PathPrefix: path });
  expect(Roles).toHaveLength(1);
  const [entry] = Roles!;
  expect(keys(entry!)).toEqual([
    "Arn",
    "AssumeRolePolicyDocument",
    "CreateDate",
    "Description",
    "MaxSessionDuration",
    "MaxSigninSessionDuration",
    "Path",
    "RoleId",
    "RoleName",
  ]);
  expect(entry!.Description).toBe("A description");
  expect(entry!.MaxSessionDuration).toBe(7200);
  expect(entry!.MaxSigninSessionDuration).toBe(10800);

  const { Role } = await iam.getRole({ RoleName: name });
  expect(keys(Role!)).toEqual(
    [...keys(entry!), "PermissionsBoundary", "RoleLastUsed", "Tags"].sort(),
  );
  // The members that both return are the same.
  for (const key of keys(entry!)) {
    expect((Role as Record<string, unknown>)[key]).toEqual(
      (entry as Record<string, unknown>)[key],
    );
  }
});

test("a minimal role's ListRoles entry has MaxSessionDuration 3600 and MaxSigninSessionDuration 3600 and no Description", async () => {
  const path = uniquePath("list-minimal");
  const name = roleName("list-minimal");
  names.push(name);
  await iam.createRole({
    RoleName: name,
    Path: path,
    AssumeRolePolicyDocument: trustPolicy(),
  });
  const { Roles } = await iam.listRoles({ PathPrefix: path });
  expect(keys(Roles![0]!)).toEqual([
    "Arn",
    "AssumeRolePolicyDocument",
    "CreateDate",
    "MaxSessionDuration",
    "MaxSigninSessionDuration",
    "Path",
    "RoleId",
    "RoleName",
  ]);
  expect(Roles![0]!.MaxSessionDuration).toBe(3600);
  expect(Roles![0]!.MaxSigninSessionDuration).toBe(3600);
});
