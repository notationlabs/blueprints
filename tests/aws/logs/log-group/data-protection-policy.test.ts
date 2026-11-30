import { afterAll, beforeAll, expect, test } from "vitest";
import {
  CreateLogGroupCommand,
  DeleteDataProtectionPolicyCommand,
  GetDataProtectionPolicyCommand,
  PutDataProtectionPolicyCommand,
} from "@aws-sdk/client-cloudwatch-logs";
import {
  caught,
  describe as read,
  destroy,
  groupName,
  logs,
} from "./helpers.ts";
import { accountId } from "./kms.ts";

const names: string[] = [];
let account: string;

beforeAll(async () => {
  account = await accountId();
});

afterAll(async () => {
  for (const name of names) await destroy(name);
});

async function newGroup(label: string): Promise<string> {
  const name = groupName(label);
  names.push(name);
  await logs.send(new CreateLogGroupCommand({ logGroupName: name }));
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
  await logs.send(
    new PutDataProtectionPolicyCommand({
      logGroupIdentifier: name,
      policyDocument: document,
    }),
  );
  const got = await logs.send(
    new GetDataProtectionPolicyCommand({ logGroupIdentifier: name }),
  );
  expect(got.logGroupIdentifier).toBe(name);
  expect(got.policyDocument).toBe(document);
  expect(got.lastUpdatedTime).toBeTypeOf("number");
  expect((await read(name))!.dataProtectionStatus).toBe("ACTIVATED");
});

test("get on a log group that never had a data protection policy returns an empty response", async () => {
  const name = await newGroup("dp-get-none");
  const { $metadata, ...rest } = await logs.send(
    new GetDataProtectionPolicyCommand({ logGroupIdentifier: name }),
  );
  expect($metadata.httpStatusCode).toBe(200);
  expect(rest).toEqual({});
});

test("a second put replaces the whole data protection policy document", async () => {
  const name = await newGroup("dp-replace");
  await logs.send(
    new PutDataProtectionPolicyCommand({
      logGroupIdentifier: name,
      policyDocument: JSON.stringify(policy("EmailAddress")),
    }),
  );
  const second = JSON.stringify(policy("Address"));
  await logs.send(
    new PutDataProtectionPolicyCommand({
      logGroupIdentifier: name,
      policyDocument: second,
    }),
  );
  const got = await logs.send(
    new GetDataProtectionPolicyCommand({ logGroupIdentifier: name }),
  );
  expect(got.policyDocument).toBe(second);
});

test("put, get and delete of a data protection policy accept the log group ARN, and get returns the group name", async () => {
  const name = await newGroup("dp-arn");
  const arn = (await read(name))!.logGroupArn!;
  const document = JSON.stringify(policy("EmailAddress"));
  const put = await logs.send(
    new PutDataProtectionPolicyCommand({
      logGroupIdentifier: arn,
      policyDocument: document,
    }),
  );
  expect(put.logGroupIdentifier).toBe(name);
  const got = await logs.send(
    new GetDataProtectionPolicyCommand({ logGroupIdentifier: arn }),
  );
  expect(got.logGroupIdentifier).toBe(name);
  expect(got.policyDocument).toBe(document);
  await logs.send(
    new DeleteDataProtectionPolicyCommand({ logGroupIdentifier: arn }),
  );
  const after = await logs.send(
    new GetDataProtectionPolicyCommand({ logGroupIdentifier: arn }),
  );
  expect(after).not.toHaveProperty("policyDocument");
});

test("delete removes the data protection policy, leaves dataProtectionStatus DELETED, and a second delete succeeds", async () => {
  const name = await newGroup("dp-delete");
  await logs.send(
    new PutDataProtectionPolicyCommand({
      logGroupIdentifier: name,
      policyDocument: JSON.stringify(policy("EmailAddress")),
    }),
  );
  await logs.send(
    new DeleteDataProtectionPolicyCommand({ logGroupIdentifier: name }),
  );
  const { $metadata, ...rest } = await logs.send(
    new GetDataProtectionPolicyCommand({ logGroupIdentifier: name }),
  );
  expect(rest).toEqual({});
  expect((await read(name))!.dataProtectionStatus).toBe("DELETED");
  const again = await logs.send(
    new DeleteDataProtectionPolicyCommand({ logGroupIdentifier: name }),
  );
  expect(again.$metadata.httpStatusCode).toBe(200);
  expect((await read(name))!.dataProtectionStatus).toBe("DELETED");
});

test("delete on a log group that never had a data protection policy is refused with ResourceNotFoundException", async () => {
  const name = await newGroup("dp-delete-none");
  const error = await caught(() =>
    logs.send(
      new DeleteDataProtectionPolicyCommand({ logGroupIdentifier: name }),
    ),
  );
  expect(error).toEqual({
    name: "ResourceNotFoundException",
    message: `In DeleteDataProtectionPolicyInternalImpl request, there is no related DataProtectionPolicy with policyKey ${account}:${name}.`,
    status: 400,
  });
  expect(await read(name)).not.toHaveProperty("dataProtectionStatus");
});

test("put of a data protection policy without a Version is refused with InvalidParameterException and sets no policy", async () => {
  const name = await newGroup("dp-invalid");
  const error = await caught(() =>
    logs.send(
      new PutDataProtectionPolicyCommand({
        logGroupIdentifier: name,
        policyDocument: '{"Name":"x"}',
      }),
    ),
  );
  expect(error).toEqual({
    name: "InvalidParameterException",
    message: "Policy Version is required",
    status: 400,
  });
  expect(await read(name)).not.toHaveProperty("dataProtectionStatus");
});

test("put of a data protection policy on a missing log group is refused with ResourceNotFoundException", async () => {
  const name = groupName("dp-missing");
  const error = await caught(() =>
    logs.send(
      new PutDataProtectionPolicyCommand({
        logGroupIdentifier: name,
        policyDocument: JSON.stringify(policy("EmailAddress")),
      }),
    ),
  );
  expect(error).toEqual({
    name: "ResourceNotFoundException",
    message: `Log group '${name}' for owner '${account}' cannot be found`,
    status: 400,
  });
});

test("get and delete of a data protection policy on a missing log group are refused with ResourceNotFoundException", async () => {
  const name = groupName("dp-missing");
  const expected = {
    name: "ResourceNotFoundException",
    message: `Log group '${name}' for owner '${account}' cannot be found`,
    status: 400,
  };
  expect(
    await caught(() =>
      logs.send(
        new GetDataProtectionPolicyCommand({ logGroupIdentifier: name }),
      ),
    ),
  ).toEqual(expected);
  expect(
    await caught(() =>
      logs.send(
        new DeleteDataProtectionPolicyCommand({ logGroupIdentifier: name }),
      ),
    ),
  ).toEqual(expected);
});
