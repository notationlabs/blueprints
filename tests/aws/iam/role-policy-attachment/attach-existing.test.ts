import { expect, test } from "vitest";
import { iam, withoutMetadata } from "../helpers.ts";
import { lambdaBasic, resources } from "./helpers.ts";

const { createRole } = resources();

test("attaching a policy that is already attached to the role succeeds and the role still has it attached once", async () => {
  const role = await createRole("rpa-attach-again");
  await iam.attachRolePolicy({ RoleName: role.name, PolicyArn: lambdaBasic });
  const before = withoutMetadata(
    await iam.listAttachedRolePolicies({ RoleName: role.name }),
  );

  const output = await iam.attachRolePolicy({
    RoleName: role.name,
    PolicyArn: lambdaBasic,
  });
  expect(withoutMetadata(output)).toEqual({});

  const after = withoutMetadata(
    await iam.listAttachedRolePolicies({ RoleName: role.name }),
  );
  expect(after).toEqual(before);
  expect(after.AttachedPolicies).toEqual([
    { PolicyName: "AWSLambdaBasicExecutionRole", PolicyArn: lambdaBasic },
  ]);
});
