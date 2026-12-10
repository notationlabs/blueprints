import { expect, test } from "vitest";
import {
  decodePolicy,
  iam,
  permissionsPolicy,
  withoutMetadata,
} from "../helpers.ts";
import { roles } from "./helpers.ts";

const createRole = roles();

test("PutRolePolicy on an existing name with the same document succeeds and leaves the policy unchanged", async () => {
  const role = await createRole("rp-put-same");
  const input = {
    RoleName: role,
    PolicyName: "read",
    PolicyDocument: permissionsPolicy(),
  };
  await iam.putRolePolicy(input);
  const before = withoutMetadata(
    await iam.getRolePolicy({ RoleName: role, PolicyName: "read" }),
  );

  await iam.putRolePolicy(input);

  expect(
    withoutMetadata(
      await iam.getRolePolicy({ RoleName: role, PolicyName: "read" }),
    ),
  ).toEqual(before);
  expect((await iam.listRolePolicies({ RoleName: role })).PolicyNames).toEqual([
    "read",
  ]);
});

test("PutRolePolicy on an existing name with another document replaces the whole document, and GetRolePolicy returns the new one at once", async () => {
  const role = await createRole("rp-put-other");
  const first = {
    Version: "2012-10-17",
    Statement: [
      { Sid: "Get", Effect: "Allow", Action: "s3:GetObject", Resource: "*" },
      { Sid: "List", Effect: "Allow", Action: "s3:ListBucket", Resource: "*" },
    ],
  };
  const second = {
    Statement: [
      { Sid: "Put", Effect: "Deny", Action: "s3:PutObject", Resource: "*" },
    ],
  };
  await iam.putRolePolicy({
    RoleName: role,
    PolicyName: "p",
    PolicyDocument: JSON.stringify(first),
  });
  await iam.putRolePolicy({
    RoleName: role,
    PolicyName: "p",
    PolicyDocument: JSON.stringify(second),
  });

  const policy = await iam.getRolePolicy({ RoleName: role, PolicyName: "p" });
  // Nothing of the first document is kept, not even its Version.
  expect(decodePolicy(policy.PolicyDocument)).toEqual(second);
  expect((await iam.listRolePolicies({ RoleName: role })).PolicyNames).toEqual([
    "p",
  ]);
});

test("policy names are case-insensitive within a role: putting P1 after p1 replaces p1's document, and ListRolePolicies still shows the name p1", async () => {
  const role = await createRole("rp-put-case");
  await iam.putRolePolicy({
    RoleName: role,
    PolicyName: "p1",
    PolicyDocument: permissionsPolicy("s3:GetObject"),
  });
  const replacement = permissionsPolicy("s3:PutObject");
  await iam.putRolePolicy({
    RoleName: role,
    PolicyName: "P1",
    PolicyDocument: replacement,
  });

  expect(
    withoutMetadata(await iam.listRolePolicies({ RoleName: role })),
  ).toEqual({ PolicyNames: ["p1"], IsTruncated: false });
  const policy = await iam.getRolePolicy({ RoleName: role, PolicyName: "p1" });
  expect(decodePolicy(policy.PolicyDocument)).toEqual(JSON.parse(replacement));
});
