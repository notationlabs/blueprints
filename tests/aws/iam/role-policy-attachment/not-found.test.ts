import { expect, test } from "vitest";
import { AwsNotFoundError } from "../../../../blueprints/aws/iam/index.ts";
import { expectError } from "../../../helpers.ts";
import { failure, iam } from "../helpers.ts";
import { resources } from "./helpers.ts";

const { missingRole } = resources();

test("listing the attached policies of a role that doesn't exist is NoSuchEntityException 404 'The role with name {name} cannot be found.'", async () => {
  const name = missingRole("rpa-list-no-role");

  const error = await failure(iam.listAttachedRolePolicies({ RoleName: name }));
  expectError(error, AwsNotFoundError, {
    kind: "not found",
    code: "NoSuchEntityException",
    status: 404,
    message: "The role with name {RoleName} cannot be found.",
  });
  expect(error.message).toBe(`The role with name ${name} cannot be found.`);
});
