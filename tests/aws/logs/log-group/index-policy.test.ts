import { afterAll, expect, test } from "vitest";
import {
  CreateLogGroupCommand,
  DeleteIndexPolicyCommand,
  DescribeIndexPoliciesCommand,
  PutIndexPolicyCommand,
} from "@aws-sdk/client-cloudwatch-logs";
import {
  caught,
  describe as read,
  destroy,
  groupName,
  logs,
} from "./helpers.ts";

const names: string[] = [];
afterAll(async () => {
  for (const name of names) await destroy(name);
});

async function newGroup(label: string): Promise<string> {
  const name = groupName(label);
  names.push(name);
  await logs.send(new CreateLogGroupCommand({ logGroupName: name }));
  return name;
}

async function policies(name: string) {
  const { indexPolicies } = await logs.send(
    new DescribeIndexPoliciesCommand({ logGroupIdentifiers: [name] }),
  );
  return indexPolicies;
}

test("a field index policy reads back by group name with the document as sent, source LOG_GROUP, and the group ARN as identifier", async () => {
  const name = await newGroup("index-put");
  const arn = (await read(name))!.logGroupArn!;
  const document = '{ "Fields": ["requestId"] }';
  await logs.send(
    new PutIndexPolicyCommand({
      logGroupIdentifier: name,
      policyDocument: document,
    }),
  );
  const list = await policies(name);
  expect(list).toHaveLength(1);
  expect(list![0]).toEqual({
    logGroupIdentifier: arn,
    policyDocument: document,
    source: "LOG_GROUP",
    lastUpdateTime: expect.any(Number),
  });
});

test("describe of field index policies on a log group with none returns an empty list", async () => {
  const name = await newGroup("index-none");
  expect(await policies(name)).toEqual([]);
});

test("delete removes the field index policy, and a second delete is refused with ResourceNotFoundException", async () => {
  const name = await newGroup("index-delete");
  await logs.send(
    new PutIndexPolicyCommand({
      logGroupIdentifier: name,
      policyDocument: '{"Fields":["requestId"]}',
    }),
  );
  await logs.send(new DeleteIndexPolicyCommand({ logGroupIdentifier: name }));
  expect(await policies(name)).toEqual([]);
  const error = await caught(() =>
    logs.send(new DeleteIndexPolicyCommand({ logGroupIdentifier: name })),
  );
  expect(error).toEqual({
    name: "ResourceNotFoundException",
    message: "Specified resource does not exist!",
    status: 400,
  });
});

test("put of a field index policy that isn't JSON, or whose Fields is not a list, is refused with InvalidParameterException", async () => {
  const name = await newGroup("index-invalid");
  for (const policyDocument of ['{"Fields":"requestId"}', "not json"]) {
    const error = await caught(() =>
      logs.send(
        new PutIndexPolicyCommand({ logGroupIdentifier: name, policyDocument }),
      ),
    );
    expect(error).toEqual({
      name: "InvalidParameterException",
      message: "Policy document contains invalid JSON format.",
      status: 400,
    });
  }
  expect(await policies(name)).toEqual([]);
});

test("put of a field index policy on a missing log group is refused with ResourceNotFoundException", async () => {
  const error = await caught(() =>
    logs.send(
      new PutIndexPolicyCommand({
        logGroupIdentifier: groupName("index-missing"),
        policyDocument: '{"Fields":["requestId"]}',
      }),
    ),
  );
  expect(error).toEqual({
    name: "ResourceNotFoundException",
    message: "Log group cannot be found.",
    status: 400,
  });
});

test("describe and delete of a field index policy on a missing log group are refused with ResourceNotFoundException", async () => {
  const name = groupName("index-missing");
  const expected = {
    name: "ResourceNotFoundException",
    message: "Log group cannot be found.",
    status: 400,
  };
  expect(await caught(() => policies(name))).toEqual(expected);
  expect(
    await caught(() =>
      logs.send(new DeleteIndexPolicyCommand({ logGroupIdentifier: name })),
    ),
  ).toEqual(expected);
});
