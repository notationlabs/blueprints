import { afterAll, expect, test } from "vitest";
import { matchError } from "@notation/blueprints-core";
import {
  describe as read,
  destroy,
  failure,
  groupName,
  logs,
} from "./helpers.ts";

const names: string[] = [];
afterAll(async () => {
  for (const name of names) await destroy(name);
});

const missingGroup = {
  kind: "not found",
  code: "ResourceNotFoundException",
  status: 400,
  message: "Log group cannot be found.",
};

async function newGroup(label: string): Promise<string> {
  const name = groupName(label);
  names.push(name);
  await logs.createLogGroup({ logGroupName: name });
  return name;
}

async function policies(name: string) {
  const { indexPolicies } = await logs.describeIndexPolicies({
    logGroupIdentifiers: [name],
  });
  return indexPolicies;
}

test("a field index policy reads back by group name with the document as sent, source LOG_GROUP, and the group ARN as identifier", async () => {
  const name = await newGroup("index-put");
  const arn = (await read(name))!.logGroupArn;
  const document = '{ "Fields": ["requestId"] }';
  await logs.putIndexPolicy({
    logGroupIdentifier: name,
    policyDocument: document,
  });
  const list = await policies(name);
  expect(list).toHaveLength(1);
  expect(list[0]).toEqual({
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
  await logs.putIndexPolicy({
    logGroupIdentifier: name,
    policyDocument: '{"Fields":["requestId"]}',
  });
  await logs.deleteIndexPolicy({ logGroupIdentifier: name });
  expect(await policies(name)).toEqual([]);
  const error = await failure(
    logs.deleteIndexPolicy({ logGroupIdentifier: name }),
  );
  // The blueprint lists no entry for this message.
  expect(matchError(error, logs.deleteIndexPolicy)).toBeUndefined();
  expect(error.name).toBe("ResourceNotFoundException");
  expect(error.message).toBe("Specified resource does not exist!");
});

test("put of a field index policy that isn't JSON, or whose Fields is not a list, is refused with InvalidParameterException", async () => {
  const name = await newGroup("index-invalid");
  for (const policyDocument of ['{"Fields":"requestId"}', "not json"]) {
    const error = await failure(
      logs.putIndexPolicy({ logGroupIdentifier: name, policyDocument }),
    );
    expect(matchError(error, logs.putIndexPolicy)).toEqual({
      kind: "invalid input",
      code: "InvalidParameterException",
      status: 400,
      message: "Policy document contains invalid JSON format.",
      callMayHaveApplied: false,
    });
  }
  expect(await policies(name)).toEqual([]);
});

test("put of a field index policy on a missing log group is refused with ResourceNotFoundException", async () => {
  const error = await failure(
    logs.putIndexPolicy({
      logGroupIdentifier: groupName("index-missing"),
      policyDocument: '{"Fields":["requestId"]}',
    }),
  );
  expect(matchError(error, logs.putIndexPolicy)).toEqual(missingGroup);
});

test("describe and delete of a field index policy on a missing log group are refused with ResourceNotFoundException", async () => {
  const name = groupName("index-missing");
  expect(
    matchError(await failure(policies(name)), logs.describeIndexPolicies),
  ).toEqual(missingGroup);
  expect(
    matchError(
      await failure(logs.deleteIndexPolicy({ logGroupIdentifier: name })),
      logs.deleteIndexPolicy,
    ),
  ).toEqual(missingGroup);
});
