import { afterAll, expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/iam/index.ts";
import { failure, iam, trustPolicy, withoutMetadata } from "../helpers.ts";
import {
  expectAnswer,
  roleExists,
  roleTracker,
  validationError,
} from "./helpers-settings.ts";

const roles = roleTracker();
afterAll(() => roles.destroyRoles());

async function descriptionOf(name: string) {
  return (await iam.getRole({ RoleName: name })).Role;
}

const tooLong = validationError(
  "1 validation error detected: Value at 'description' failed to satisfy constraint: Member must have length less than or equal to 1000",
);
const badCharacter = validationError(
  "1 validation error detected: Value at 'description' failed to satisfy constraint: Member must satisfy regular expression pattern: [\\u0009\\u000A\\u000D\\u0020-\\u007E\\u00A1-\\u00FF]*",
);

test("UpdateRole with Description replaces the description, and the next GetRole returns it", async () => {
  const name = await roles.create("desc-update", { Description: "before" });
  await iam.updateRole({ RoleName: name, Description: "after" });
  expect((await descriptionOf(name)).Description).toBe("after");
});

test("UpdateRoleDescription replaces the description and returns the role with Arn, AssumeRolePolicyDocument, CreateDate, Description, Path, RoleId and RoleName only, even when the role has tags, a boundary and session limits", async () => {
  const name = await roles.create("desc-urd", {
    Description: "before",
    MaxSessionDuration: 7200,
    MaxSigninSessionDuration: 10800,
    PermissionsBoundary: "arn:aws:iam::aws:policy/ReadOnlyAccess",
    Tags: [{ Key: "team", Value: "a" }],
  });
  const created = (await iam.getRole({ RoleName: name })).Role;
  const returned = withoutMetadata(
    await iam.updateRoleDescription({ RoleName: name, Description: "after" }),
  );
  expect(returned).toEqual({
    Role: {
      Path: "/",
      RoleName: name,
      RoleId: created.RoleId,
      Arn: created.Arn,
      CreateDate: expect.any(Date),
      AssumeRolePolicyDocument: created.AssumeRolePolicyDocument,
      Description: "after",
    },
  });
  expect((await descriptionOf(name)).Description).toBe("after");
});

test("UpdateRole without Description keeps the role's description", async () => {
  const name = await roles.create("desc-keep", { Description: "kept" });
  await iam.updateRole({ RoleName: name, MaxSessionDuration: 7200 });
  await iam.updateRole({ RoleName: name });
  const role = await descriptionOf(name);
  expect(role.Description).toBe("kept");
  expect(role.MaxSessionDuration).toBe(7200);
});

test('an empty Description, given to CreateRole, UpdateRole or UpdateRoleDescription, is returned by GetRole as "", not left out', async () => {
  const created = await roles.create("desc-empty", { Description: "" });
  expect(await descriptionOf(created)).toHaveProperty("Description", "");

  const updated = await roles.create("desc-empty-update", {
    Description: "something",
  });
  await iam.updateRole({ RoleName: updated, Description: "" });
  expect(await descriptionOf(updated)).toHaveProperty("Description", "");

  const described = await roles.create("desc-empty-urd", {
    Description: "something",
  });
  await iam.updateRoleDescription({ RoleName: described, Description: "" });
  expect(await descriptionOf(described)).toHaveProperty("Description", "");
});

test("a Description of 1,000 characters is accepted by CreateRole, UpdateRole and UpdateRoleDescription", async () => {
  const text = "a".repeat(1000);
  const name = await roles.create("desc-1000", { Description: text });
  expect((await descriptionOf(name)).Description).toBe(text);
  const other = "b".repeat(1000);
  await iam.updateRole({ RoleName: name, Description: other });
  expect((await descriptionOf(name)).Description).toBe(other);
  await iam.updateRoleDescription({ RoleName: name, Description: text });
  expect((await descriptionOf(name)).Description).toBe(text);
});

test("CreateRole refuses a Description of 1,001 characters with ValidationError (400), and creates no role", async () => {
  const name = roles.name("desc-1001");
  const error = await failure(
    iam.createRole({
      RoleName: name,
      AssumeRolePolicyDocument: trustPolicy(),
      Description: "a".repeat(1001),
    }),
  );
  expect(await roleExists(name)).toBe(false);
  expectAnswer(error, AwsInvalidInputError, tooLong);
});

test("UpdateRole refuses a Description of 1,001 characters with ValidationError (400), and keeps the description", async () => {
  const name = await roles.create("desc-1001-update", { Description: "kept" });
  const error = await failure(
    iam.updateRole({ RoleName: name, Description: "a".repeat(1001) }),
  );
  expect((await descriptionOf(name)).Description).toBe("kept");
  expectAnswer(error, AwsInvalidInputError, tooLong);
});

test("UpdateRoleDescription refuses a Description of 1,001 characters with ValidationError (400)", async () => {
  const name = await roles.create("desc-1001-urd", { Description: "kept" });
  const error = await failure(
    iam.updateRoleDescription({
      RoleName: name,
      Description: "a".repeat(1001),
    }),
  );
  expect((await descriptionOf(name)).Description).toBe("kept");
  expectAnswer(error, AwsInvalidInputError, tooLong);
});

test("characters from U+00A1 to U+00FF, tab, line feed and carriage return are accepted in a Description", async () => {
  const text = "\t\n\r ~¡ÿé";
  const name = await roles.create("desc-latin", { Description: text });
  expect((await descriptionOf(name)).Description).toBe(text);
});

test("CreateRole refuses a Description with U+0080 with ValidationError (400) naming the pattern, and creates no role", async () => {
  const name = roles.name("desc-u0080");
  const error = await failure(
    iam.createRole({
      RoleName: name,
      AssumeRolePolicyDocument: trustPolicy(),
      Description: "a\u0080",
    }),
  );
  expect(await roleExists(name)).toBe(false);
  expectAnswer(error, AwsInvalidInputError, badCharacter);
});

test("UpdateRole refuses a Description with an emoji or with U+0080 with ValidationError (400) naming the pattern", async () => {
  const name = await roles.create("desc-emoji", { Description: "kept" });
  const emoji = await failure(
    iam.updateRole({ RoleName: name, Description: "a😀" }),
  );
  const control = await failure(
    iam.updateRole({ RoleName: name, Description: "a\u0080" }),
  );
  expect((await descriptionOf(name)).Description).toBe("kept");
  expect([emoji.code, emoji.message]).toEqual([control.code, control.message]);
  expectAnswer(emoji, AwsInvalidInputError, badCharacter);
});

test("UpdateRoleDescription refuses a Description with U+0080 with ValidationError (400) naming the pattern", async () => {
  const name = await roles.create("desc-u0080-urd", { Description: "kept" });
  const error = await failure(
    iam.updateRoleDescription({ RoleName: name, Description: "a\u0080" }),
  );
  expect((await descriptionOf(name)).Description).toBe("kept");
  expectAnswer(error, AwsInvalidInputError, badCharacter);
});
