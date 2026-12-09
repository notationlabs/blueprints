import { afterAll, expect, test } from "vitest";
import {
  destroyRole,
  failure,
  iam,
  roleName,
  trustPolicy,
} from "../helpers.ts";
import { AwsAlreadyExistsError } from "../../../../blueprints/aws/iam/index.ts";
import { expectError } from "../../../helpers.ts";

const names: string[] = [];
// Deleting a role takes several calls, so deleting many takes longer than a
// hook's default timeout.
afterAll(async () => {
  for (const name of names) await destroyRole(name);
}, 120_000);

const alreadyExists = {
  kind: "already exists",
  code: "EntityAlreadyExistsException",
  status: 409,
  message: "Role with name {RoleName} already exists.",
};

async function state(name: string) {
  const { Role } = await iam.getRole({ RoleName: name });
  const { Tags } = await iam.listRoleTags({ RoleName: name });
  return { Role, Tags };
}

test("creating a role whose name exists is refused with the same or different input, and the role is unchanged", async () => {
  const name = roleName("create-existing");
  names.push(name);
  const input = {
    RoleName: name,
    AssumeRolePolicyDocument: trustPolicy(),
    Description: "first",
    Tags: [{ Key: "a", Value: "1" }],
  };
  await iam.createRole(input);
  const before = await state(name);

  const same = await failure(iam.createRole(input));
  expectError(same, AwsAlreadyExistsError, alreadyExists);
  expect(same.message).toBe(`Role with name ${name} already exists.`);

  expectError(
    await failure(
      iam.createRole({
        RoleName: name,
        Path: "/bp/",
        AssumeRolePolicyDocument: trustPolicy("ec2.amazonaws.com"),
        Description: "second",
        MaxSessionDuration: 7200,
        PermissionsBoundary: "arn:aws:iam::aws:policy/ReadOnlyAccess",
        Tags: [{ Key: "a", Value: "2" }],
      }),
    ),
    AwsAlreadyExistsError,
    alreadyExists,
  );

  const after = await state(name);
  expect(after).toEqual(before);
  expect(after.Role!.Path).toBe("/");
  expect(after.Role!.Description).toBe("first");
  expect(after.Role!.MaxSessionDuration).toBe(3600);
  expect(after.Role!.PermissionsBoundary).toBeUndefined();
  expect(after.Tags).toEqual([{ Key: "a", Value: "1" }]);
});

test("creating a role with the name of an existing role in another letter case is refused, naming the name as sent, and the role is unchanged", async () => {
  const name = roleName("create-case");
  names.push(name);
  await iam.createRole({
    RoleName: name,
    AssumeRolePolicyDocument: trustPolicy(),
  });
  const before = (await iam.getRole({ RoleName: name })).Role!;

  const upper = name.toUpperCase();
  const error = await failure(
    iam.createRole({
      RoleName: upper,
      AssumeRolePolicyDocument: trustPolicy(),
    }),
  );
  expectError(error, AwsAlreadyExistsError, alreadyExists);
  expect(error.message).toBe(`Role with name ${upper} already exists.`);

  expect((await iam.getRole({ RoleName: name })).Role).toEqual(before);
});
