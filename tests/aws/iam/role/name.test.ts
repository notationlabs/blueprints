import { afterAll, expect, test } from "vitest";
import {
  decodePolicy,
  destroyRole,
  failure,
  iam,
  roleName,
  trustPolicy,
} from "../helpers.ts";
import type { CreateRoleInput } from "../../../../blueprints/aws/iam/index.ts";
import { expectValidation, uniquePath } from "./helpers-core.ts";

// Only names that the service could accept go here.
const names: string[] = [];
// Deleting a role takes several calls, so deleting many takes longer than a
// hook's default timeout.
afterAll(async () => {
  for (const name of names) await destroyRole(name);
}, 120_000);

const create = (input: Omit<CreateRoleInput, "AssumeRolePolicyDocument">) =>
  iam.createRole({ AssumeRolePolicyDocument: trustPolicy(), ...input });

const pattern =
  "The specified value for roleName is invalid. It must contain only alphanumeric characters and/or the following: +=,.@_-";

// The refused creates are made under a path that no other run uses, so that
// ListRoles shows that none of them made a role.
async function rolesUnder(path: string) {
  const { Roles } = await iam.listRoles({ PathPrefix: path });
  return Roles ?? [];
}

test("a name of 64 characters is accepted, and 65 is refused with a ValidationError of the length", async () => {
  const base = roleName("name-64");
  const name = `${base}-${"a".repeat(64 - base.length - 1)}`;
  expect(name).toHaveLength(64);
  names.push(name);
  await create({ RoleName: name });
  expect((await iam.getRole({ RoleName: name })).Role!.RoleName).toBe(name);

  const path = uniquePath("name-65");
  const error = await failure(create({ RoleName: `${name}b`, Path: path }));
  expect(await rolesUnder(path)).toEqual([]);
  expectValidation(
    error,
    "1 validation error detected: Value at 'roleName' failed to satisfy constraint: Member must have length less than or equal to 64",
  );
});

test("a name may contain a-z A-Z 0-9 + = , . @ _ -", async () => {
  const name = `${roleName("name-chars")}-aZ09+=,.@_`;
  names.push(name);
  await create({ RoleName: name });
  expect((await iam.getRole({ RoleName: name })).Role!.RoleName).toBe(name);
});

test("a name with a space, / , * or : is refused with a ValidationError of the characters, and makes no role", async () => {
  const path = uniquePath("name-chars");
  const errors = [];
  for (const character of [" ", "/", "*", ":"]) {
    errors.push(
      await failure(
        create({ RoleName: `${roleName("name")}${character}x`, Path: path }),
      ),
    );
  }
  expect(await rolesUnder(path)).toEqual([]);
  expectValidation(errors, pattern);
});

test("an empty name is refused by the service with the ValidationError of the characters, not of the length", async () => {
  const path = uniquePath("name-empty");
  const error = await failure(create({ RoleName: "", Path: path }));
  expect(await rolesUnder(path)).toEqual([]);
  expectValidation(error, pattern);
});

test("a create without RoleName is sent by the SDK and refused by the service with a ValidationError that the member must not be null", async () => {
  const path = uniquePath("name-missing");
  const error = await failure(create({ Path: path } as never));
  // An answer from AWS, not a refusal by the SDK before it sent the request.
  expect(error.status).toBe(400);
  expect(await rolesUnder(path)).toEqual([]);
  expectValidation(
    error,
    "1 validation error detected: Value at 'roleName' failed to satisfy constraint: Member must not be null",
  );
});

test("each call that takes a role's name finds the role by its name in another letter case, and GetRole and UpdateRoleDescription return the name it was created with", async () => {
  const name = `${roleName("name-case")}-MiXeD`;
  names.push(name);
  const created = await create({ RoleName: name });
  const upper = name.toUpperCase();
  const lower = name.toLowerCase();
  const read = async () => (await iam.getRole({ RoleName: upper })).Role!;

  for (const other of [upper, lower]) {
    const role = await read();
    expect((await iam.getRole({ RoleName: other })).Role).toEqual(role);
    expect(role.RoleName).toBe(name);
    expect(role.RoleId).toBe(created.Role!.RoleId);
  }

  await iam.updateRole({ RoleName: upper, Description: "by UpdateRole" });
  expect((await read()).Description).toBe("by UpdateRole");

  const described = await iam.updateRoleDescription({
    RoleName: lower,
    Description: "by UpdateRoleDescription",
  });
  expect(described.Role.RoleName).toBe(name);
  expect((await read()).Description).toBe("by UpdateRoleDescription");

  await iam.updateAssumeRolePolicy({
    RoleName: upper,
    PolicyDocument: trustPolicy("ec2.amazonaws.com"),
  });
  expect(decodePolicy((await read()).AssumeRolePolicyDocument)).toEqual(
    JSON.parse(trustPolicy("ec2.amazonaws.com")),
  );

  const boundary = "arn:aws:iam::aws:policy/ReadOnlyAccess";
  await iam.putRolePermissionsBoundary({
    RoleName: lower,
    PermissionsBoundary: boundary,
  });
  expect((await read()).PermissionsBoundary?.PermissionsBoundaryArn).toBe(
    boundary,
  );
  await iam.deleteRolePermissionsBoundary({ RoleName: upper });
  expect(await read()).not.toHaveProperty("PermissionsBoundary");

  await iam.tagRole({ RoleName: lower, Tags: [{ Key: "a", Value: "1" }] });
  expect((await iam.listRoleTags({ RoleName: upper })).Tags).toEqual([
    { Key: "a", Value: "1" },
  ]);
  await iam.untagRole({ RoleName: lower, TagKeys: ["a"] });
  expect((await iam.listRoleTags({ RoleName: lower })).Tags).toEqual([]);

  await iam.deleteRole({ RoleName: upper });
  expect((await failure(iam.getRole({ RoleName: name }))).code).toBe(
    "NoSuchEntityException",
  );
});
