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
import {
  accountId,
  expectValidation,
  notFound,
  uniquePath,
} from "./helpers-core.ts";

const names: string[] = [];
// Deleting a role takes several calls, so deleting many takes longer than a
// hook's default timeout.
afterAll(async () => {
  for (const name of names) await destroyRole(name);
}, 120_000);

const shape =
  "The specified value for path is invalid. It must begin and end with / and contain only alphanumeric characters and/or / characters.";

const characters =
  "The specified value for path is invalid. It must begin and end with / and must be alphanumeric, including the following common characters: equal (=), comma (,), period (.), at (@), and hyphen (-)";

// A refused create of the name, after which the role doesn't exist.
async function refused(name: string, Path: string) {
  // Deleted after the file in case the service accepts it.
  names.push(name);
  const error = await failure(
    iam.createRole({
      RoleName: name,
      Path,
      AssumeRolePolicyDocument: trustPolicy(),
    }),
  );
  expectError(
    await failure(iam.getRole({ RoleName: name })),
    AwsNotFoundError,
    notFound(name),
  );
  return error;
}

test("a nested path is part of the ARN, arn:aws:iam::{account}:role{Path}{RoleName}, and ListRoles with the path as PathPrefix returns the role", async () => {
  const name = roleName("path-nested");
  names.push(name);
  const path = `${uniquePath("path")}a/`;
  const created = await iam.createRole({
    RoleName: name,
    Path: path,
    AssumeRolePolicyDocument: trustPolicy(),
  });
  const arn = `arn:aws:iam::${await accountId()}:role${path}${name}`;
  expect(created.Role!.Arn).toBe(arn);
  expect(created.Role!.Path).toBe(path);

  const { Role } = await iam.getRole({ RoleName: name });
  expect(Role!.Path).toBe(path);
  expect(Role!.Arn).toBe(arn);

  for (const prefix of [path, path.slice(0, path.indexOf("/", 1) + 1)]) {
    const { Roles } = await iam.listRoles({ PathPrefix: prefix });
    expect(Roles!.map((role) => role.RoleName)).toEqual([name]);
  }
});

test("a path may contain a-z A-Z 0-9 + , - . = @ _ besides /", async () => {
  const name = roleName("path-chars");
  names.push(name);
  const path = `${uniquePath("path")}aZ09+,-.=@_/`;
  await iam.createRole({
    RoleName: name,
    Path: path,
    AssumeRolePolicyDocument: trustPolicy(),
  });
  expect((await iam.getRole({ RoleName: name })).Role!.Path).toBe(path);
});

test("a path without a leading /, without a trailing /, empty, or with a character outside ! to ~ such as a space, is refused with a ValidationError of its shape, and makes no role", async () => {
  const errors = [];
  for (const path of ["bp/", "/bp", "bp", "", "/b p/"]) {
    errors.push(await refused(roleName("path-shape"), path));
  }
  expectValidation(errors, shape);
});

test("a path that begins and ends with / and has a character of ! to ~ other than letters, digits, / and + , - . = @ _, such as ! ~ * : or #, is refused with a ValidationError of its characters, and makes no role", async () => {
  const errors = [];
  for (const character of ["!", "~", "*", ":", "#"]) {
    errors.push(await refused(roleName("path-chars"), `/b${character}p/`));
  }
  expectValidation(errors, characters);
});

test("a path of 512 characters is accepted, and 513 is refused with a ValidationError of the length", async () => {
  const name = roleName("path-512");
  names.push(name);
  const prefix = uniquePath("path");
  const path = `${prefix}${"a".repeat(512 - prefix.length - 1)}/`;
  expect(path).toHaveLength(512);
  await iam.createRole({
    RoleName: name,
    Path: path,
    AssumeRolePolicyDocument: trustPolicy(),
  });
  const { Role } = await iam.getRole({ RoleName: name });
  expect(Role!.Path).toBe(path);
  expect(Role!.Arn).toBe(
    `arn:aws:iam::${await accountId()}:role${path}${name}`,
  );

  expectValidation(
    await refused(
      roleName("path-513"),
      `${prefix}${"a".repeat(512 - prefix.length)}/`,
    ),
    "1 validation error detected: Value at 'path' failed to satisfy constraint: Member must have length less than or equal to 512",
  );
});
