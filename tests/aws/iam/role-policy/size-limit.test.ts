import { expect, test } from "vitest";
import { failure, iam } from "../helpers.ts";
import {
  AwsInvalidInputError,
  AwsQuotaExceededError,
} from "../../../../blueprints/aws/iam/index.ts";
import { expectError } from "../../../helpers.ts";
import { policyOfLength, roles } from "./helpers.ts";

const createRole = roles();

function quota(role: string) {
  return {
    kind: "quota",
    code: "LimitExceededException",
    status: 409,
    message: `Maximum policy size of 10240 bytes exceeded for role ${role}`,
  };
}

// Adds `count` spaces after the document's opening brace.
const padded = (document: string, count: number) =>
  `{${" ".repeat(count)}${document.slice(1)}`;

test("a role's only inline policy may have 10,240 characters, and 10,241 is refused with LimitExceededException 409; the policy name does not count", async () => {
  const role = await createRole("rp-size-one");
  const name = "n".repeat(128);
  await iam.putRolePolicy({
    RoleName: role,
    PolicyName: name,
    PolicyDocument: policyOfLength(10240),
  });

  expectError(
    await failure(
      iam.putRolePolicy({
        RoleName: role,
        PolicyName: name,
        PolicyDocument: policyOfLength(10241),
      }),
    ),
    AwsQuotaExceededError,
    quota(role),
  );
  // The refused put left the accepted document.
  const { PolicyDocument } = await iam.getRolePolicy({
    RoleName: role,
    PolicyName: name,
  });
  expect(decodeURIComponent(PolicyDocument)).toBe(policyOfLength(10240));
});

test("white space does not count toward the 10,240 characters: 10,240 non-white-space characters with 5,000 spaces are accepted, and 10,241 with 5,000 spaces are refused", async () => {
  const role = await createRole("rp-size-space");
  const accepted = padded(policyOfLength(10240), 5000);
  expect(accepted).toHaveLength(15240);
  await iam.putRolePolicy({
    RoleName: role,
    PolicyName: "p",
    PolicyDocument: accepted,
  });
  const { PolicyDocument } = await iam.getRolePolicy({
    RoleName: role,
    PolicyName: "p",
  });
  // IAM keeps the document without its white space.
  expect(decodeURIComponent(PolicyDocument)).toBe(policyOfLength(10240));

  expectError(
    await failure(
      iam.putRolePolicy({
        RoleName: role,
        PolicyName: "p",
        PolicyDocument: padded(policyOfLength(10241), 5000),
      }),
    ),
    AwsQuotaExceededError,
    quota(role),
  );
});

test("the 10,240 characters are the sum over a role's inline policies: 6,000 and 4,240 are accepted, and a second policy of 4,241 or 6,000 is refused", async () => {
  const role = await createRole("rp-size-sum");
  await iam.putRolePolicy({
    RoleName: role,
    PolicyName: "a",
    PolicyDocument: policyOfLength(6000),
  });
  for (const length of [6000, 4241]) {
    expectError(
      await failure(
        iam.putRolePolicy({
          RoleName: role,
          PolicyName: "b",
          PolicyDocument: policyOfLength(length),
        }),
      ),
      AwsQuotaExceededError,
      quota(role),
    );
  }
  expect((await iam.listRolePolicies({ RoleName: role })).PolicyNames).toEqual([
    "a",
  ]);
  await iam.putRolePolicy({
    RoleName: role,
    PolicyName: "b",
    PolicyDocument: policyOfLength(4240),
  });
  expect((await iam.listRolePolicies({ RoleName: role })).PolicyNames).toEqual([
    "a",
    "b",
  ]);
});

test("replacing a policy counts its new document in place of the old one: a policy of 6,000 can be replaced by one of 10,240 when it is the role's only policy", async () => {
  const role = await createRole("rp-size-replace");
  await iam.putRolePolicy({
    RoleName: role,
    PolicyName: "a",
    PolicyDocument: policyOfLength(6000),
  });
  await iam.putRolePolicy({
    RoleName: role,
    PolicyName: "a",
    PolicyDocument: policyOfLength(10240),
  });
  const { PolicyDocument } = await iam.getRolePolicy({
    RoleName: role,
    PolicyName: "a",
  });
  expect(decodeURIComponent(PolicyDocument)).toBe(policyOfLength(10240));
});

test("a document of up to 10,240 characters, white space included, is kept as sent, and a longer one is kept with its white space removed", async () => {
  const role = await createRole("rp-size-minify");
  const read = async () =>
    decodeURIComponent(
      (await iam.getRolePolicy({ RoleName: role, PolicyName: "p" }))
        .PolicyDocument,
    );
  const put = (PolicyDocument: string) =>
    iam.putRolePolicy({ RoleName: role, PolicyName: "p", PolicyDocument });
  const compact = policyOfLength(6000);

  const kept = padded(compact, 4240);
  expect(kept).toHaveLength(10240);
  await put(kept);
  expect(await read()).toBe(kept);

  await put(padded(compact, 4241));
  expect(await read()).toBe(compact);

  // Line feeds and indentation inside the document are removed too.
  const pretty = JSON.stringify(JSON.parse(policyOfLength(10200)), null, 2);
  expect(pretty.length).toBeGreaterThan(10240);
  await put(pretty);
  expect(await read()).toBe(policyOfLength(10200));
});

test("U+00E9 counts as one character toward the 10,240", async () => {
  const role = await createRole("rp-size-latin1");
  // A Resource with \u00e9 in place of * makes the document 10,240
  // characters, and 10,241 bytes in UTF-8.
  const resource = "arn:aws:s3:::b/\u00e9";
  const document = policyOfLength(10240 - resource.length + 1).replace(
    '"Resource":"*"',
    `"Resource":"${resource}"`,
  );
  expect(document).toHaveLength(10240);
  await iam.putRolePolicy({
    RoleName: role,
    PolicyName: "p",
    PolicyDocument: document,
  });
  const { PolicyDocument } = await iam.getRolePolicy({
    RoleName: role,
    PolicyName: "p",
  });
  expect(decodeURIComponent(PolicyDocument)).toBe(document);
});

test("a document of more than 131,072 characters, white space included, is refused with a ValidationError", async () => {
  const role = await createRole("rp-size-raw");
  const error = await failure(
    iam.putRolePolicy({
      RoleName: role,
      PolicyName: "p",
      PolicyDocument: padded(policyOfLength(200), 131072 - 200 + 1),
    }),
  );
  expect((await iam.listRolePolicies({ RoleName: role })).PolicyNames).toEqual(
    [],
  );
  expectError(error, AwsInvalidInputError, {
    kind: "invalid input",
    code: "ValidationError",
    status: 400,
    message:
      "1 validation error detected: Value at 'policyDocument' failed to satisfy constraint: Member must have length less than or equal to 131072",
  });
});
