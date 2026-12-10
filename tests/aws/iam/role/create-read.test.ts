import { afterAll, expect, test } from "vitest";
import {
  decodePolicy,
  destroyRole,
  iam,
  roleName,
  trustPolicy,
  withoutMetadata,
} from "../helpers.ts";
import { accountId, keys, uniquePath } from "./helpers-core.ts";

const names: string[] = [];
// Deleting a role takes several calls, so deleting many takes longer than a
// hook's default timeout.
afterAll(async () => {
  for (const name of names) await destroyRole(name);
}, 120_000);

const boundary = "arn:aws:iam::aws:policy/ReadOnlyAccess";

test("a role created with only RoleName and AssumeRolePolicyDocument reads at once with GetRole's defaults: Path /, MaxSessionDuration 3600, MaxSigninSessionDuration 3600, RoleLastUsed {}, an AROA RoleId, and no Description, Tags, PermissionsBoundary or SourceRoleTemplate", async () => {
  const name = roleName("create-minimal");
  names.push(name);
  const created = await iam.createRole({
    RoleName: name,
    AssumeRolePolicyDocument: trustPolicy(),
  });

  const { Role } = withoutMetadata(await iam.getRole({ RoleName: name }));
  expect(keys(Role!)).toEqual([
    "Arn",
    "AssumeRolePolicyDocument",
    "CreateDate",
    "MaxSessionDuration",
    "MaxSigninSessionDuration",
    "Path",
    "RoleId",
    "RoleLastUsed",
    "RoleName",
  ]);
  expect(Role!.RoleName).toBe(name);
  expect(Role!.Path).toBe("/");
  expect(Role!.MaxSessionDuration).toBe(3600);
  expect(Role!.MaxSigninSessionDuration).toBe(3600);
  expect(Role!.RoleLastUsed).toEqual({});
  expect(Role!.RoleId).toMatch(/^AROA[A-Z0-9]+$/);
  expect(Role!.RoleId).toBe(created.Role!.RoleId);
  expect(Role!.Arn).toBe(`arn:aws:iam::${await accountId()}:role/${name}`);
  expect(decodePolicy(Role!.AssumeRolePolicyDocument!)).toEqual(
    JSON.parse(trustPolicy()),
  );
});

test("CreateRole's Role, for a minimal create, has Arn, AssumeRolePolicyDocument, CreateDate, Path, RoleId and RoleName only", async () => {
  const name = roleName("create-response");
  names.push(name);
  const { Role } = withoutMetadata(
    await iam.createRole({
      RoleName: name,
      AssumeRolePolicyDocument: trustPolicy(),
    }),
  );
  expect(keys(Role!)).toEqual([
    "Arn",
    "AssumeRolePolicyDocument",
    "CreateDate",
    "Path",
    "RoleId",
    "RoleName",
  ]);
  expect(Role!.RoleName).toBe(name);
  expect(Role!.Path).toBe("/");
  expect(Role!.RoleId).toMatch(/^AROA/);
});

test("CreateRole's Role, for a create with every input, adds MaxSigninSessionDuration, PermissionsBoundary and Tags but not Description or MaxSessionDuration", async () => {
  const name = roleName("create-response-full");
  names.push(name);
  const { Role } = withoutMetadata(
    await iam.createRole({
      RoleName: name,
      Path: "/bp/",
      AssumeRolePolicyDocument: trustPolicy(),
      Description: "A description",
      MaxSessionDuration: 7200,
      MaxSigninSessionDuration: 10800,
      PermissionsBoundary: boundary,
      Tags: [{ Key: "a", Value: "1" }],
    }),
  );
  expect(keys(Role!)).toEqual([
    "Arn",
    "AssumeRolePolicyDocument",
    "CreateDate",
    "MaxSigninSessionDuration",
    "Path",
    "PermissionsBoundary",
    "RoleId",
    "RoleName",
    "Tags",
  ]);
  expect(Role!.Path).toBe("/bp/");
  expect(Role!.MaxSigninSessionDuration).toBe(10800);
  expect(Role!.Tags).toEqual([{ Key: "a", Value: "1" }]);
  expect(Role!.PermissionsBoundary).toEqual({
    PermissionsBoundaryType: "Policy",
    PermissionsBoundaryArn: boundary,
  });
});

test("CreateRole returns the trust policy URL-encoded exactly as sent, with its white space, and GetRole and ListRoles return it URL-encoded with the white space removed", async () => {
  const name = roleName("create-encoding");
  names.push(name);
  const path = uniquePath("create-encoding");
  const sent = JSON.stringify(JSON.parse(trustPolicy()), null, 2);
  expect(sent).toMatch(/\n /);
  const created = await iam.createRole({
    RoleName: name,
    Path: path,
    AssumeRolePolicyDocument: sent,
  });
  expect(created.Role!.AssumeRolePolicyDocument).toBe(encodeURIComponent(sent));
  expect(decodeURIComponent(created.Role!.AssumeRolePolicyDocument!)).toBe(
    sent,
  );

  const read = (await iam.getRole({ RoleName: name })).Role!;
  const stored = decodeURIComponent(read.AssumeRolePolicyDocument!);
  expect(stored).toBe(JSON.stringify(JSON.parse(sent)));
  expect(stored).not.toMatch(/\s/);
  expect(read.AssumeRolePolicyDocument).toBe(encodeURIComponent(stored));

  const { Roles } = await iam.listRoles({ PathPrefix: path });
  expect(Roles.map((role) => role.AssumeRolePolicyDocument)).toEqual([
    read.AssumeRolePolicyDocument,
  ]);
});
