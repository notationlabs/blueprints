import { expect, test } from "vitest";
import { iam, withoutMetadata } from "../helpers.ts";
import { lambdaBasic, resources } from "./helpers.ts";

const { createRole } = resources();

test("AttachRolePolicy attaches the policy, and ListAttachedRolePolicies lists it at once with its PolicyName and PolicyArn", async () => {
  const role = await createRole("rpa-attach");

  const output = await iam.attachRolePolicy({
    RoleName: role.name,
    PolicyArn: lambdaBasic,
  });
  expect(withoutMetadata(output)).toEqual({});

  const list = await iam.listAttachedRolePolicies({ RoleName: role.name });
  expect(withoutMetadata(list)).toEqual({
    AttachedPolicies: [
      { PolicyName: "AWSLambdaBasicExecutionRole", PolicyArn: lambdaBasic },
    ],
    IsTruncated: false,
  });
});
