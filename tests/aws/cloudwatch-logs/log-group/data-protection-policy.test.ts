import { afterAll, expect, test } from "vitest";
import { matchError } from "@notation/blueprints-core";
import {
  describe as read,
  destroy,
  failure,
  groupName,
  httpStatus,
  logs,
  withoutMetadata,
} from "./helpers.ts";
import { accountId } from "./kms.ts";

const names: string[] = [];

afterAll(async () => {
  for (const name of names) await destroy(name);
});

const missingGroup = {
  kind: "not found",
  code: "ResourceNotFoundException",
  status: 400,
  message:
    "Log group '{log_group_name}' for owner '{account_id}' cannot be found",
};

async function newGroup(label: string): Promise<string> {
  const name = groupName(label);
  names.push(name);
  await logs.createLogGroup({ logGroupName: name });
  return name;
}

// A minimal policy: one audit statement and one mask statement for a single
// managed data identifier.
function policy(identifier: string): object {
  const dataIdentifier = [
    `arn:aws:dataprotection::aws:data-identifier/${identifier}`,
  ];
  return {
    Name: "data-protection-policy",
    Description: "",
    Version: "2021-06-01",
    Statement: [
      {
        Sid: "audit-policy",
        DataIdentifier: dataIdentifier,
        Operation: { Audit: { FindingsDestination: {} } },
      },
      {
        Sid: "redact-policy",
        DataIdentifier: dataIdentifier,
        Operation: { Deidentify: { MaskConfig: {} } },
      },
    ],
  };
}

test("a data protection policy reads back byte-for-byte as sent and the group's dataProtectionStatus becomes ACTIVATED", async () => {
  const name = await newGroup("dp-put");
  expect(await read(name)).not.toHaveProperty("dataProtectionStatus");
  const document = JSON.stringify(policy("EmailAddress"), null, 2);
  await logs.putDataProtectionPolicy({
    logGroupIdentifier: name,
    policyDocument: document,
  });
  const got = await logs.getDataProtectionPolicy({ logGroupIdentifier: name });
  expect(got.logGroupIdentifier).toBe(name);
  expect(got.policyDocument).toBe(document);
  expect(got.lastUpdatedTime).toBeTypeOf("number");
  expect((await read(name))!.dataProtectionStatus).toBe("ACTIVATED");
});

test("get on a log group that never had a data protection policy returns an empty response", async () => {
  const name = await newGroup("dp-get-none");
  const response = await logs.getDataProtectionPolicy({
    logGroupIdentifier: name,
  });
  expect(httpStatus(response)).toBe(200);
  expect(withoutMetadata(response)).toEqual({});
});

test("a second put replaces the whole data protection policy document", async () => {
  const name = await newGroup("dp-replace");
  await logs.putDataProtectionPolicy({
    logGroupIdentifier: name,
    policyDocument: JSON.stringify(policy("EmailAddress")),
  });
  const second = JSON.stringify(policy("Address"));
  await logs.putDataProtectionPolicy({
    logGroupIdentifier: name,
    policyDocument: second,
  });
  const got = await logs.getDataProtectionPolicy({ logGroupIdentifier: name });
  expect(got.policyDocument).toBe(second);
});

test("put, get and delete of a data protection policy accept the log group ARN, and get returns the group name", async () => {
  const name = await newGroup("dp-arn");
  const arn = (await read(name))!.logGroupArn;
  const document = JSON.stringify(policy("EmailAddress"));
  const put = await logs.putDataProtectionPolicy({
    logGroupIdentifier: arn,
    policyDocument: document,
  });
  expect(put.logGroupIdentifier).toBe(name);
  const got = await logs.getDataProtectionPolicy({ logGroupIdentifier: arn });
  expect(got.logGroupIdentifier).toBe(name);
  expect(got.policyDocument).toBe(document);
  await logs.deleteDataProtectionPolicy({ logGroupIdentifier: arn });
  const after = await logs.getDataProtectionPolicy({ logGroupIdentifier: arn });
  expect(after).not.toHaveProperty("policyDocument");
});

test("delete removes the data protection policy, leaves dataProtectionStatus DELETED, and a second delete succeeds", async () => {
  const name = await newGroup("dp-delete");
  await logs.putDataProtectionPolicy({
    logGroupIdentifier: name,
    policyDocument: JSON.stringify(policy("EmailAddress")),
  });
  await logs.deleteDataProtectionPolicy({ logGroupIdentifier: name });
  expect(
    withoutMetadata(
      await logs.getDataProtectionPolicy({ logGroupIdentifier: name }),
    ),
  ).toEqual({});
  expect((await read(name))!.dataProtectionStatus).toBe("DELETED");
  const again = await logs.deleteDataProtectionPolicy({
    logGroupIdentifier: name,
  });
  expect(httpStatus(again)).toBe(200);
  expect((await read(name))!.dataProtectionStatus).toBe("DELETED");
});

test("delete on a log group that never had a data protection policy is refused with ResourceNotFoundException", async () => {
  const name = await newGroup("dp-delete-none");
  const error = await failure(
    logs.deleteDataProtectionPolicy({ logGroupIdentifier: name }),
  );
  expect(matchError(error, logs.deleteDataProtectionPolicy)).toEqual({
    kind: "refused",
    code: "ResourceNotFoundException",
    status: 400,
    message:
      "In DeleteDataProtectionPolicyInternalImpl request, there is no related DataProtectionPolicy with policyKey {account_id}:{log_group_name}.",
  });
  // The values of the template's placeholders.
  expect(error.message).toBe(
    `In DeleteDataProtectionPolicyInternalImpl request, there is no related DataProtectionPolicy with policyKey ${await accountId()}:${name}.`,
  );
  expect(await read(name)).not.toHaveProperty("dataProtectionStatus");
});

test("put of a data protection policy without a Version is refused with InvalidParameterException and sets no policy", async () => {
  const name = await newGroup("dp-invalid");
  const error = await failure(
    logs.putDataProtectionPolicy({
      logGroupIdentifier: name,
      policyDocument: '{"Name":"x"}',
    }),
  );
  expect(matchError(error, logs.putDataProtectionPolicy)).toEqual({
    kind: "invalid input",
    code: "InvalidParameterException",
    status: 400,
    message: "Policy Version is required",
    callMayHaveApplied: false,
  });
  expect(await read(name)).not.toHaveProperty("dataProtectionStatus");
});

test("put of a data protection policy on a missing log group is refused with ResourceNotFoundException", async () => {
  const name = groupName("dp-missing");
  const error = await failure(
    logs.putDataProtectionPolicy({
      logGroupIdentifier: name,
      policyDocument: JSON.stringify(policy("EmailAddress")),
    }),
  );
  expect(matchError(error, logs.putDataProtectionPolicy)).toEqual(missingGroup);
});

test("get and delete of a data protection policy on a missing log group are refused with ResourceNotFoundException", async () => {
  const name = groupName("dp-missing");
  expect(
    matchError(
      await failure(logs.getDataProtectionPolicy({ logGroupIdentifier: name })),
      logs.getDataProtectionPolicy,
    ),
  ).toEqual(missingGroup);
  expect(
    matchError(
      await failure(
        logs.deleteDataProtectionPolicy({ logGroupIdentifier: name }),
      ),
      logs.deleteDataProtectionPolicy,
    ),
  ).toEqual(missingGroup);
});
