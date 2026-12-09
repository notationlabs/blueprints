import { expect, test } from "vitest";
import { failure, iam, permissionsPolicy } from "../helpers.ts";
import { AwsInvalidInputError } from "../../../../blueprints/aws/iam/index.ts";
import { expectError } from "../../../helpers.ts";
import { roles } from "./helpers.ts";

const createRole = roles();

function refused(message: string) {
  return {
    kind: "invalid input",
    code: "ValidationError",
    status: 400,
    message,
  };
}
const pattern = refused(
  "The specified value for policyName is invalid. It must contain only alphanumeric characters and/or the following: +=,.@_-",
);

test("a policy name of 128 characters is accepted, and 129 is refused with a ValidationError", async () => {
  const role = await createRole("rp-name-length");
  const name = "a".repeat(128);
  await iam.putRolePolicy({
    RoleName: role,
    PolicyName: name,
    PolicyDocument: permissionsPolicy(),
  });
  expect(
    (await iam.getRolePolicy({ RoleName: role, PolicyName: name })).PolicyName,
  ).toBe(name);

  const error = await failure(
    iam.putRolePolicy({
      RoleName: role,
      PolicyName: `${name}a`,
      PolicyDocument: permissionsPolicy(),
    }),
  );
  expect((await iam.listRolePolicies({ RoleName: role })).PolicyNames).toEqual([
    name,
  ]);
  expectError(
    error,
    AwsInvalidInputError,
    refused(
      "1 validation error detected: Value at 'policyName' failed to satisfy constraint: Member must have length less than or equal to 128",
    ),
  );
});

test("a policy name may contain a-z A-Z 0-9 and _ + = , . @ -", async () => {
  const role = await createRole("rp-name-chars");
  const name = "aZ09_+=,.@-";
  await iam.putRolePolicy({
    RoleName: role,
    PolicyName: name,
    PolicyDocument: permissionsPolicy(),
  });
  expect((await iam.listRolePolicies({ RoleName: role })).PolicyNames).toEqual([
    name,
  ]);
});

test("a policy name with a space, /, *, ?, !, # or :, or an empty name, is refused with a ValidationError that names the allowed characters", async () => {
  const role = await createRole("rp-name-pattern");
  const errors = [];
  for (const name of ["a b", "a/b", "a*b", "a?b", "a!b", "a#b", "a:b", ""]) {
    errors.push(
      await failure(
        iam.putRolePolicy({
          RoleName: role,
          PolicyName: name,
          PolicyDocument: permissionsPolicy(),
        }),
      ),
    );
  }
  expect((await iam.listRolePolicies({ RoleName: role })).PolicyNames).toEqual(
    [],
  );
  for (const error of errors) expectError(error, AwsInvalidInputError, pattern);
});

test("a PutRolePolicy without PolicyName is sent by the SDK and refused with a ValidationError", async () => {
  const role = await createRole("rp-name-missing");
  expectError(
    await failure(
      iam.putRolePolicy({
        RoleName: role,
        PolicyDocument: permissionsPolicy(),
      } as never),
    ),
    AwsInvalidInputError,
    refused(
      "1 validation error detected: Value at 'policyName' failed to satisfy constraint: Member must not be null",
    ),
  );
});
