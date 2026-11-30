import { afterAll, expect, test } from "vitest";
import {
  CreateLogGroupCommand,
  DeleteLogGroupCommand,
  DeleteResourcePolicyCommand,
  DescribeResourcePoliciesCommand,
  PutResourcePolicyCommand,
  type LogGroup,
} from "@aws-sdk/client-cloudwatch-logs";
import {
  caught,
  describe as read,
  destroy,
  groupName,
  logs,
} from "./helpers.ts";

const conflict = {
  name: "OperationAbortedException",
  message:
    "A conflicting operation is currently in progress against this resource. Please try again.",
  status: 400,
};

const names: string[] = [];
afterAll(async () => {
  for (const name of names) await destroy(name);
});

async function create(label: string): Promise<LogGroup> {
  const name = groupName(label);
  names.push(name);
  await logs.send(new CreateLogGroupCommand({ logGroupName: name }));
  return (await read(name))!;
}

// Actions are sent as one-element arrays, so the normalised form is visible.
function documentFor(group: LogGroup, action = "logs:PutLogEvents"): string {
  return JSON.stringify({
    Version: "2012-10-17",
    Statement: [
      {
        Sid: "DeliveryToGroup",
        Effect: "Allow",
        Principal: { Service: "delivery.logs.amazonaws.com" },
        Action: [action],
        Resource: group.arn,
      },
    ],
  });
}

function put(
  group: LogGroup,
  input: {
    policyDocument?: string;
    expectedRevisionId?: string;
    policyName?: string;
  } = {},
) {
  return logs.send(
    new PutResourcePolicyCommand({
      resourceArn: group.logGroupArn,
      policyDocument: documentFor(group),
      ...input,
    }),
  );
}

async function policies(group: LogGroup) {
  const { resourcePolicies } = await logs.send(
    new DescribeResourcePoliciesCommand({
      resourceArn: group.logGroupArn,
      policyScope: "RESOURCE",
    }),
  );
  return resourcePolicies;
}

test("a resource policy cannot be attached by the log group arn ending in :*, only by logGroupArn", async () => {
  const group = await create("rp-arn");
  expect(
    await caught(() =>
      logs.send(
        new PutResourcePolicyCommand({
          resourceArn: group.arn,
          policyDocument: documentFor(group),
        }),
      ),
    ),
  ).toEqual({
    name: "ValidationException",
    message: "Invalid resourceArn",
    status: 400,
  });
  expect(await policies(group)).toEqual([]);
});

test("a resource policy on a log group is refused when a policyName is also given", async () => {
  const group = await create("rp-name");
  expect(await caught(() => put(group, { policyName: "delivery" }))).toEqual({
    name: "InvalidParameterException",
    message:
      "Both policy name and resource arn cannot be specified at the same time.",
    status: 400,
  });
  expect(await policies(group)).toEqual([]);
});

test("a log group with no resource policy describes as an empty list", async () => {
  const group = await create("rp-empty");
  expect(await policies(group)).toEqual([]);
});

test("describing resource policies by resourceArn without policyScope RESOURCE is refused", async () => {
  const group = await create("rp-scope");
  expect(
    await caught(() =>
      logs.send(
        new DescribeResourcePoliciesCommand({ resourceArn: group.logGroupArn }),
      ),
    ),
  ).toEqual({
    name: "InvalidParameterException",
    message: "Cannot provide ResourceArn for PolicyScope ACCOUNT",
    status: 400,
  });
});

test("a first resource policy is created with no name or expectedRevisionId, gets revisionId 1, and reads back with a normalised document", async () => {
  const group = await create("rp-create");
  const document = documentFor(group);
  const before = Date.now();
  const response = await put(group, { policyDocument: document });
  expect(response.revisionId).toBe("1");
  // The response echoes the document as sent and has no revisionId or policyName inside it.
  expect(response.resourcePolicy).toEqual({
    policyDocument: document,
    lastUpdatedTime: expect.any(Number),
    policyScope: "RESOURCE",
    resourceArn: group.logGroupArn,
  });

  const described = await policies(group);
  expect(described).toHaveLength(1);
  // The read document collapses one-element arrays to strings, so it differs from the sent one.
  expect(described![0]).toEqual({
    policyDocument: document.replace(
      '"Action":["logs:PutLogEvents"]',
      '"Action":"logs:PutLogEvents"',
    ),
    lastUpdatedTime: expect.any(Number),
    policyScope: "RESOURCE",
    resourceArn: group.logGroupArn,
    revisionId: "1",
  });
  expect(described![0].policyDocument).not.toBe(document);
  expect(described![0].lastUpdatedTime).toBeGreaterThanOrEqual(before - 60_000);
});

test("creating a first resource policy with an expectedRevisionId is refused as a conflict", async () => {
  const group = await create("rp-create-rev");
  expect(await caught(() => put(group, { expectedRevisionId: "1" }))).toEqual(
    conflict,
  );
  expect(await policies(group)).toEqual([]);
});

test("updating a resource policy without expectedRevisionId is refused as a conflict, so a group has at most one policy", async () => {
  const group = await create("rp-update-norev");
  await put(group);
  expect(
    await caught(() =>
      put(group, {
        policyDocument: documentFor(group, "logs:CreateLogStream"),
      }),
    ),
  ).toEqual(conflict);
  const described = await policies(group);
  expect(described).toHaveLength(1);
  expect(described![0].policyDocument).toContain(
    '"Action":"logs:PutLogEvents"',
  );
  expect(described![0].revisionId).toBe("1");
});

test("updating a resource policy with a wrong expectedRevisionId is refused as a conflict", async () => {
  const group = await create("rp-update-wrongrev");
  await put(group);
  expect(
    await caught(() =>
      put(group, {
        expectedRevisionId: "7",
        policyDocument: documentFor(group, "logs:CreateLogStream"),
      }),
    ),
  ).toEqual(conflict);
  expect((await policies(group))![0].policyDocument).toContain(
    '"Action":"logs:PutLogEvents"',
  );
});

test("each update of a resource policy increments revisionId by one, even when the document is unchanged", async () => {
  const group = await create("rp-update");
  const changed = documentFor(group, "logs:CreateLogStream");
  expect((await put(group)).revisionId).toBe("1");
  expect(
    (await put(group, { expectedRevisionId: "1", policyDocument: changed }))
      .revisionId,
  ).toBe("2");
  expect(
    (await put(group, { expectedRevisionId: "2", policyDocument: changed }))
      .revisionId,
  ).toBe("3");
  const described = await policies(group);
  expect(described).toHaveLength(1);
  expect(described![0].revisionId).toBe("3");
  expect(described![0].policyDocument).toContain(
    '"Action":"logs:CreateLogStream"',
  );
});

test("deleting a resource policy needs the current expectedRevisionId, and a new policy after it starts at revisionId 1", async () => {
  const group = await create("rp-delete");
  await put(group);
  await put(group, { expectedRevisionId: "1" });
  const remove = (input: {
    expectedRevisionId?: string;
    policyName?: string;
  }) =>
    logs.send(
      new DeleteResourcePolicyCommand({
        resourceArn: group.logGroupArn,
        ...input,
      }),
    );

  expect(await caught(() => remove({}))).toEqual({
    name: "InvalidParameterException",
    message: "Invalid ExpectedRevisionId",
    status: 400,
  });
  expect(await caught(() => remove({ expectedRevisionId: "1" }))).toEqual(
    conflict,
  );
  expect(
    await caught(() =>
      remove({ expectedRevisionId: "2", policyName: "delivery" }),
    ),
  ).toEqual({
    name: "InvalidParameterException",
    message:
      "Both policy name and resource arn cannot be specified at the same time.",
    status: 400,
  });
  expect(await policies(group)).toHaveLength(1);

  const response = await remove({ expectedRevisionId: "2" });
  expect(response.$metadata.httpStatusCode).toBe(200);
  expect(await policies(group)).toEqual([]);
  expect((await put(group)).revisionId).toBe("1");
});

test("deleting a resource policy from a log group that has none fails with ResourceNotFoundException", async () => {
  const group = await create("rp-delete-none");
  expect(
    await caught(() =>
      logs.send(
        new DeleteResourcePolicyCommand({
          resourceArn: group.logGroupArn,
          expectedRevisionId: "1",
        }),
      ),
    ),
  ).toEqual({
    name: "ResourceNotFoundException",
    message: "No policy found for ResourceArn",
    status: 400,
  });
});

test("deleting a log group removes its resource policy, so a re-created group of the same name has none", async () => {
  const group = await create("rp-recreate");
  await put(group);
  await logs.send(
    new DeleteLogGroupCommand({ logGroupName: group.logGroupName }),
  );
  await logs.send(
    new CreateLogGroupCommand({ logGroupName: group.logGroupName }),
  );
  const recreated = (await read(group.logGroupName!))!;
  expect(recreated.logGroupArn).toBe(group.logGroupArn);
  expect(await policies(recreated)).toEqual([]);
  expect((await put(recreated)).revisionId).toBe("1");
});

test("putting a resource policy on a log group that does not exist fails with ResourceNotFoundException", async () => {
  const group = await create("rp-missing");
  await logs.send(
    new DeleteLogGroupCommand({ logGroupName: group.logGroupName }),
  );
  expect(await caught(() => put(group))).toEqual({
    name: "ResourceNotFoundException",
    message: "The specified log group does not exist.",
    status: 400,
  });
});

test("on a log group that does not exist, DescribeResourcePolicies returns an empty list and DeleteResourcePolicy fails with ResourceNotFoundException", async () => {
  const group = await create("rp-missing-read");
  await logs.send(
    new DeleteLogGroupCommand({ logGroupName: group.logGroupName }),
  );
  const { resourcePolicies } = await logs.send(
    new DescribeResourcePoliciesCommand({
      resourceArn: group.logGroupArn,
      policyScope: "RESOURCE",
    }),
  );
  expect(resourcePolicies).toEqual([]);
  expect(
    await caught(() =>
      logs.send(
        new DeleteResourcePolicyCommand({
          resourceArn: group.logGroupArn,
          expectedRevisionId: "1",
        }),
      ),
    ),
  ).toEqual({
    name: "ResourceNotFoundException",
    message: "No policy found for ResourceArn",
    status: 400,
  });
});
