import { expect, test } from "vitest";
import {
  decodePolicy,
  iam,
  permissionsPolicy,
  withoutMetadata,
} from "../helpers.ts";
import { roles } from "./helpers.ts";

const createRole = roles();

// A document with white space that JSON.stringify would not write.
const spaced = `{
\t"Version": "2012-10-17",
  "Statement": [ { "Effect": "Allow", "Action": "s3:GetObject", "Resource": "*" } ]
}`;

test("PutRolePolicy creates the policy, and GetRolePolicy at once returns RoleName, PolicyName and the document URL-encoded exactly as sent, white space kept", async () => {
  const role = await createRole("rp-put-get");
  await iam.putRolePolicy({
    RoleName: role,
    PolicyName: "read",
    PolicyDocument: spaced,
  });

  const policy = withoutMetadata(
    await iam.getRolePolicy({ RoleName: role, PolicyName: "read" }),
  );
  expect(policy).toEqual({
    RoleName: role,
    PolicyName: "read",
    PolicyDocument: encodeURIComponent(spaced).replaceAll("*", "%2A"),
  });
  expect(decodeURIComponent(policy.PolicyDocument)).toBe(spaced);
});

test("GetRolePolicy with the role name in another letter case returns the policy, with RoleName in the case that was sent", async () => {
  const role = await createRole("rp-role-case");
  const document = permissionsPolicy();
  await iam.putRolePolicy({
    RoleName: role,
    PolicyName: "read",
    PolicyDocument: document,
  });

  const upper = role.toUpperCase();
  expect(upper).not.toBe(role);
  const policy = await iam.getRolePolicy({
    RoleName: upper,
    PolicyName: "read",
  });
  expect(policy.RoleName).toBe(upper);
  expect(policy.PolicyName).toBe("read");
  expect(decodePolicy(policy.PolicyDocument)).toEqual(JSON.parse(document));
});

test("GetRolePolicy with the policy name in another letter case returns the policy, with PolicyName in the case that was sent", async () => {
  const role = await createRole("rp-name-case");
  const document = permissionsPolicy();
  await iam.putRolePolicy({
    RoleName: role,
    PolicyName: "Read",
    PolicyDocument: document,
  });

  for (const name of ["read", "READ", "rEaD"]) {
    const policy = await iam.getRolePolicy({
      RoleName: role,
      PolicyName: name,
    });
    expect(policy.RoleName).toBe(role);
    expect(policy.PolicyName).toBe(name);
    expect(decodePolicy(policy.PolicyDocument)).toEqual(JSON.parse(document));
  }
});
