import { expect, test } from "vitest";
import { expectLeftOut } from "../../../helpers.ts";
import { iam } from "../helpers.ts";
import { lambdaBasic, resources } from "./helpers.ts";

const { createRole } = resources();

test("AttachRolePolicy, ListAttachedRolePolicies and DetachRolePolicy answer without the RoleName", async () => {
  const { name: RoleName } = await createRole("att-never-returned");
  const key = { RoleName, PolicyArn: lambdaBasic };
  const attached = await iam.attachRolePolicy(key);
  const listed = await iam.listAttachedRolePolicies({ RoleName });
  expect(listed.AttachedPolicies).toHaveLength(1);
  expectLeftOut(
    {
      AttachRolePolicy: attached,
      ListAttachedRolePolicies: listed,
      DetachRolePolicy: await iam.detachRolePolicy(key),
    },
    { RoleName },
  );
});
