import { expect, test } from "vitest";
import { AwsQuotaExceededError } from "../../../../blueprints/aws/iam/index.ts";
import { expectError } from "../../../helpers.ts";
import { failure, iam, sdk } from "../helpers.ts";
import { attached, resources } from "./helpers.ts";

const { createRole } = resources();

const quota = {
  kind: "quota",
  code: "LimitExceededException",
  status: 409,
  message: "Cannot exceed quota for PoliciesPerRole: 20",
};

test("a role accepts 20 managed policies; the 21st is LimitExceededException 409 'Cannot exceed quota for PoliciesPerRole: 20' and attaches nothing, while attaching one of the 20 again still succeeds", async () => {
  const role = await createRole("rpa-limit");
  // AWS managed policies at the path /, which any role can have attached.
  const { Policies } = await sdk.listPolicies({
    Scope: "AWS",
    PathPrefix: "/",
    MaxItems: 1000,
  });
  const arns = Policies!
    .filter((policy) => policy.Path === "/" && policy.IsAttachable)
    .map((policy) => policy.Arn!)
    .slice(0, 22);
  expect(arns).toHaveLength(22);

  for (const PolicyArn of arns.slice(0, 20)) {
    await iam.attachRolePolicy({ RoleName: role.name, PolicyArn });
  }
  for (const PolicyArn of arns.slice(20)) {
    expectError(
      await failure(iam.attachRolePolicy({ RoleName: role.name, PolicyArn })),
      AwsQuotaExceededError,
      quota,
    );
  }
  await iam.attachRolePolicy({ RoleName: role.name, PolicyArn: arns[0] });

  const list = await attached(role.name);
  expect(list).toHaveLength(20);
  expect([...list].sort()).toEqual(arns.slice(0, 20).sort());
});
