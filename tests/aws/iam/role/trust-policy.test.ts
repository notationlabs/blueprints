import { afterAll, beforeAll, expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsQuotaExceededError,
} from "../../../../blueprints/aws/iam/index.ts";
import { decodePolicy, failure, iam, trustPolicy } from "../helpers.ts";
import {
  accountId,
  expectAnswer,
  roleExists,
  roleTracker,
  validationError,
} from "./helpers-settings.ts";

const roles = roleTracker();
let account: string;
beforeAll(async () => {
  account = await accountId();
});
afterAll(() => roles.destroyRoles());

const statement = {
  Effect: "Allow",
  Principal: { Service: "lambda.amazonaws.com" },
  Action: "sts:AssumeRole",
};

function document(statements: object[]): string {
  return JSON.stringify({ Version: "2012-10-17", Statement: statements });
}

// A trust policy of exactly `length` characters, made long by a Sid.
function ofLength(length: number): string {
  const base = document([{ ...statement, Sid: "" }]);
  return document([{ ...statement, Sid: "a".repeat(length - base.length) }]);
}

// A trust policy whose characters other than white space number `length`,
// with spaces before its last brace that make it `total` characters long.
function padded(length: number, total: number): string {
  const text = ofLength(length);
  return text.slice(0, -1) + " ".repeat(total - length) + "}";
}

async function documentOf(name: string): Promise<string> {
  return (await iam.getRole({ RoleName: name })).Role.AssumeRolePolicyDocument;
}

const malformed = (message: string) => ({
  kind: "invalid input",
  code: "MalformedPolicyDocumentException",
  status: 400,
  message,
});
const tooLong = {
  kind: "quota",
  code: "LimitExceededException",
  status: 409,
  message: "Cannot exceed quota for ACLSizePerRole: {quota}",
};

test("UpdateAssumeRolePolicy replaces the trust policy, and the next GetRole returns the new document", async () => {
  const name = await roles.create("trust-replace");
  const replacement = document([
    {
      Effect: "Allow",
      Principal: { Service: "ec2.amazonaws.com" },
      Action: "sts:AssumeRole",
    },
  ]);
  await iam.updateAssumeRolePolicy({
    RoleName: name,
    PolicyDocument: replacement,
  });
  expect(decodePolicy(await documentOf(name))).toEqual(JSON.parse(replacement));
});

test("a trust policy that isn't JSON is refused with MalformedPolicyDocumentException (400) by CreateRole and UpdateAssumeRolePolicy, and CreateRole creates no role", async () => {
  const name = roles.name("trust-json");
  const message = "This policy contains invalid Json";
  expectAnswer(
    await failure(
      iam.createRole({ RoleName: name, AssumeRolePolicyDocument: "{not json" }),
    ),
    AwsInvalidInputError,
    malformed(message),
  );
  expect(await roleExists(name)).toBe(false);
  const existing = await roles.create("trust-json-update");
  expectAnswer(
    await failure(
      iam.updateAssumeRolePolicy({
        RoleName: existing,
        PolicyDocument: "{not json",
      }),
    ),
    AwsInvalidInputError,
    malformed(message),
  );
});

test("a trust policy naming a principal that doesn't exist is refused with MalformedPolicyDocumentException (400) 'Invalid principal in policy' by CreateRole and UpdateAssumeRolePolicy", async () => {
  const missing = `arn:aws:iam::${account}:role/bp-missing-principal-xyz`;
  const policy = document([{ ...statement, Principal: { AWS: missing } }]);
  const entry = malformed('Invalid principal in policy: "AWS":"{principal}"');
  const name = roles.name("trust-principal");
  const created = await failure(
    iam.createRole({ RoleName: name, AssumeRolePolicyDocument: policy }),
  );
  expectAnswer(created, AwsInvalidInputError, entry);
  expect(created.message).toBe(
    `Invalid principal in policy: "AWS":"${missing}"`,
  );
  expect(await roleExists(name)).toBe(false);
  const existing = await roles.create("trust-principal-update");
  const updated = await failure(
    iam.updateAssumeRolePolicy({ RoleName: existing, PolicyDocument: policy }),
  );
  expectAnswer(updated, AwsInvalidInputError, entry);
  expect(updated.message).toBe(
    `Invalid principal in policy: "AWS":"${missing}"`,
  );
});

test("a trust policy statement without Principal is refused with MalformedPolicyDocumentException (400) 'Missing required field Principal'", async () => {
  const name = await roles.create("trust-no-principal");
  const { Principal, ...rest } = statement;
  expectAnswer(
    await failure(
      iam.updateAssumeRolePolicy({
        RoleName: name,
        PolicyDocument: document([rest]),
      }),
    ),
    AwsInvalidInputError,
    malformed("Missing required field Principal"),
  );
});

test("a trust policy statement without Action is refused with MalformedPolicyDocumentException (400) 'Missing required field Action'", async () => {
  const name = await roles.create("trust-no-action");
  const { Action, ...rest } = statement;
  expectAnswer(
    await failure(
      iam.updateAssumeRolePolicy({
        RoleName: name,
        PolicyDocument: document([rest]),
      }),
    ),
    AwsInvalidInputError,
    malformed("Missing required field Action"),
  );
});

test("a trust policy statement with Resource is refused with MalformedPolicyDocumentException (400) 'Has prohibited field Resource'", async () => {
  const name = await roles.create("trust-resource");
  expectAnswer(
    await failure(
      iam.updateAssumeRolePolicy({
        RoleName: name,
        PolicyDocument: document([{ ...statement, Resource: "*" }]),
      }),
    ),
    AwsInvalidInputError,
    malformed("Has prohibited field Resource"),
  );
});

test("a trust policy with an empty Statement list is refused with MalformedPolicyDocumentException (400) 'Could not parse the policy: Statement is empty!'", async () => {
  const name = await roles.create("trust-empty");
  expectAnswer(
    await failure(
      iam.updateAssumeRolePolicy({
        RoleName: name,
        PolicyDocument: document([]),
      }),
    ),
    AwsInvalidInputError,
    malformed("Could not parse the policy: Statement is empty!"),
  );
});

test("a trust policy of 2,048 characters is accepted, and one of 2,049 is refused with LimitExceededException (409) 'Cannot exceed quota for ACLSizePerRole: 2048' by CreateRole and UpdateAssumeRolePolicy", async () => {
  expect(ofLength(2048)).toHaveLength(2048);
  expect(ofLength(2049)).toHaveLength(2049);
  const name = await roles.create("trust-2048", {
    AssumeRolePolicyDocument: ofLength(2048),
  });
  expect(decodePolicy(await documentOf(name))).toEqual(
    JSON.parse(ofLength(2048)),
  );

  const refused = roles.name("trust-2049");
  const created = await failure(
    iam.createRole({
      RoleName: refused,
      AssumeRolePolicyDocument: ofLength(2049),
    }),
  );
  expectAnswer(created, AwsQuotaExceededError, tooLong);
  expect(created.message).toBe("Cannot exceed quota for ACLSizePerRole: 2048");
  expect(await roleExists(refused)).toBe(false);

  const updated = await failure(
    iam.updateAssumeRolePolicy({
      RoleName: name,
      PolicyDocument: ofLength(2049),
    }),
  );
  expectAnswer(updated, AwsQuotaExceededError, tooLong);
  expect(updated.message).toBe("Cannot exceed quota for ACLSizePerRole: 2048");
});

test("white space doesn't count toward the 2,048-character trust policy quota: 2,048 other characters with 18,000 spaces are accepted by CreateRole and UpdateAssumeRolePolicy", async () => {
  const long = padded(2048, 20048);
  expect(long).toHaveLength(20048);
  const name = await roles.create("trust-space", {
    AssumeRolePolicyDocument: long,
  });
  expect(decodePolicy(await documentOf(name))).toEqual(JSON.parse(long));
  await iam.updateAssumeRolePolicy({ RoleName: name, PolicyDocument: long });
});

const long = padded(300, 131073);

test("CreateRole refuses a trust policy longer than 131,072 characters, even when the excess is white space, with ValidationError (400), and creates no role", async () => {
  expect(long).toHaveLength(131073);
  const name = roles.name("trust-131073");
  const error = await failure(
    iam.createRole({ RoleName: name, AssumeRolePolicyDocument: long }),
  );
  expect(await roleExists(name)).toBe(false);
  expectAnswer(
    error,
    AwsInvalidInputError,
    validationError(
      "1 validation error detected: Value at 'assumeRolePolicyDocument' failed to satisfy constraint: Member must have length less than or equal to 131072",
    ),
  );
});

test("UpdateAssumeRolePolicy refuses a trust policy longer than 131,072 characters, even when the excess is white space, with ValidationError (400)", async () => {
  const name = await roles.create("trust-131073-update");
  expectAnswer(
    await failure(
      iam.updateAssumeRolePolicy({ RoleName: name, PolicyDocument: long }),
    ),
    AwsInvalidInputError,
    validationError(
      "1 validation error detected: Value at 'policyDocument' failed to satisfy constraint: Member must have length less than or equal to 131072",
    ),
  );
});

test("a refused UpdateAssumeRolePolicy leaves the role's trust policy as it was", async () => {
  const name = await roles.create("trust-kept");
  const before = await documentOf(name);
  await failure(
    iam.updateAssumeRolePolicy({ RoleName: name, PolicyDocument: "{not json" }),
  );
  await failure(
    iam.updateAssumeRolePolicy({
      RoleName: name,
      PolicyDocument: ofLength(2049),
    }),
  );
  expect(await documentOf(name)).toBe(before);
  expect(decodePolicy(before)).toEqual(JSON.parse(trustPolicy()));
});
