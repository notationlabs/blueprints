import { expect, test } from "vitest";
import { iam } from "../helpers.ts";
import { attached, lambdaBasic, readOnly, resources } from "./helpers.ts";

const { createRole } = resources();

test("in 5 rounds, ListAttachedRolePolicies lists a policy at once after AttachRolePolicy, and doesn't at once after DetachRolePolicy", async () => {
  const role = await createRole("rpa-read-lag");
  for (let round = 0; round < 5; round++) {
    const PolicyArn = round % 2 === 0 ? readOnly : lambdaBasic;
    await iam.attachRolePolicy({ RoleName: role.name, PolicyArn });
    expect(await attached(role.name)).toEqual([PolicyArn]);
    await iam.detachRolePolicy({ RoleName: role.name, PolicyArn });
    expect(await attached(role.name)).toEqual([]);
  }
});
