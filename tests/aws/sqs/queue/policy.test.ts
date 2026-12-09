import { afterAll, expect, test } from "vitest";
import {
  attributes,
  failure,
  queueName,
  queues,
  region,
  sqs,
} from "./helpers.ts";
import { AwsInvalidInputError } from "../../../../blueprints/aws/sqs/index.ts";
import { expectError } from "../../../helpers.ts";

const made = queues();
afterAll(() => made.destroyAll());

const invalidPolicy = {
  kind: "invalid input",
  code: "InvalidAttributeValue",
  status: 400,
};

async function newQueue(label: string) {
  const name = queueName(label);
  const url = await made.create({ QueueName: name });
  const account = url.split("/").at(-2)!;
  return { url, account, arn: `arn:aws:sqs:${region}:${account}:${name}` };
}

const setPolicy = (url: string, Policy: string) =>
  sqs.setQueueAttributes({ QueueUrl: url, Attributes: { Policy } });

// A statement that is valid apart from what `change` alters.
function policyWith(arn: string, change: object = {}): string {
  return JSON.stringify({
    Version: "2012-10-17",
    Statement: [
      {
        Effect: "Allow",
        Principal: "*",
        Action: "sqs:SendMessage",
        Resource: arn,
        ...change,
      },
    ],
  });
}

test("a Policy set by SetQueueAttributes reads back at once as compact JSON with keys in the order Version, Id, Statement and Sid, Effect, Principal, Action, Resource, whatever the whitespace and key order sent", async () => {
  const { url, account, arn } = await newQueue("policy-order");
  const sent = JSON.stringify(
    {
      Statement: [
        {
          Resource: arn,
          Action: ["sqs:SendMessage", "sqs:ReceiveMessage"],
          Principal: { AWS: `arn:aws:iam::${account}:root` },
          Effect: "Allow",
          Sid: "s1",
        },
      ],
      Id: "policy-id",
      Version: "2012-10-17",
    },
    null,
    2,
  );
  await setPolicy(url, sent);
  expect((await attributes(url)).Policy).toBe(
    `{"Version":"2012-10-17","Id":"policy-id","Statement":[{"Sid":"s1","Effect":"Allow","Principal":{"AWS":"arn:aws:iam::${account}:root"},"Action":["sqs:SendMessage","sqs:ReceiveMessage"],"Resource":"${arn}"}]}`,
  );
});

test("a Policy without Version, set by CreateQueue or by SetQueueAttributes, reads back with Version 2008-10-17 added", async () => {
  const { url, arn } = await newQueue("policy-version");
  const sent = JSON.stringify({
    Statement: [
      {
        Effect: "Allow",
        Principal: "*",
        Action: "sqs:SendMessage",
        Resource: arn,
      },
    ],
  });
  const expected = `{"Version":"2008-10-17","Statement":[{"Effect":"Allow","Principal":"*","Action":"sqs:SendMessage","Resource":"${arn}"}]}`;
  await setPolicy(url, sent);
  expect((await attributes(url)).Policy).toBe(expected);
  const created = await made.create({
    QueueName: queueName("policy-version-create"),
    Attributes: { Policy: sent },
  });
  // The Resource is the first queue's ARN: CreateQueue accepts another
  // queue's ARN as the Resource too.
  expect((await attributes(created)).Policy).toBe(expected);
});

test("a Principal given as a bare account ID reads back as the account's root ARN, and a Statement given as one object reads back as a one-element array", async () => {
  const { url, account, arn } = await newQueue("policy-principal");
  await setPolicy(
    url,
    JSON.stringify({
      Version: "2012-10-17",
      Statement: {
        Effect: "Allow",
        Principal: { AWS: account },
        Action: "sqs:*",
        Resource: arn,
      },
    }),
  );
  expect((await attributes(url)).Policy).toBe(
    `{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Principal":{"AWS":"arn:aws:iam::${account}:root"},"Action":"sqs:*","Resource":"${arn}"}]}`,
  );
});

test("setting Policy to an empty string removes it, so GetQueueAttributes leaves Policy out", async () => {
  const { url, arn } = await newQueue("policy-remove");
  await setPolicy(url, policyWith(arn));
  expect((await attributes(url)).Policy).toBe(policyWith(arn));
  await setPolicy(url, "");
  expect(await attributes(url)).not.toHaveProperty("Policy");
});

test("a Policy that names another existing account's principal, another queue's ARN, a queue of another region and account, or * as the Resource, or has no Principal, is accepted and reads back as sent", async () => {
  const { url, account, arn } = await newQueue("policy-foreign");
  const accepted = [
    // The Elastic Load Balancing account of eu-north-1, an account that
    // exists and isn't the test account.
    policyWith(arn, { Principal: { AWS: "arn:aws:iam::897822967062:root" } }),
    policyWith(arn, { Principal: { Service: "sns.amazonaws.com" } }),
    policyWith(`arn:aws:sqs:${region}:${account}:another-queue`),
    policyWith("arn:aws:sqs:us-east-1:111122223333:elsewhere"),
    policyWith("*"),
    JSON.stringify({
      Version: "2012-10-17",
      Statement: [
        { Effect: "Allow", Action: "sqs:SendMessage", Resource: arn },
      ],
    }),
  ];
  for (const policy of accepted) {
    await setPolicy(url, policy);
    expect((await attributes(url)).Policy).toBe(policy);
  }
});

test("a Policy that is not JSON or not a valid policy is refused by CreateQueue and SetQueueAttributes with InvalidAttributeValue 'Invalid value for the parameter Policy.', and the queue keeps its policy", async () => {
  const { url, arn } = await newQueue("policy-invalid");
  await setPolicy(url, policyWith(arn));
  const refused = [
    "{not json",
    "{}",
    "[]",
    // A statement without Effect.
    JSON.stringify({
      Version: "2012-10-17",
      Statement: [{ Principal: "*", Action: "sqs:SendMessage", Resource: arn }],
    }),
    // A Version that IAM doesn't know.
    JSON.stringify({ ...JSON.parse(policyWith(arn)), Version: "2099-01-01" }),
    // A principal of 123456789012, an account that doesn't exist.
    policyWith(arn, { Principal: { AWS: "arn:aws:iam::123456789012:root" } }),
    policyWith(arn, { Principal: { AWS: "123456789012" } }),
  ];
  for (const policy of refused) {
    const error = await failure(setPolicy(url, policy));
    expectError(error, AwsInvalidInputError, invalidPolicy);
    expect(error.message, policy).toBe(
      "Invalid value for the parameter Policy.",
    );
    const created = await failure(
      made.create({
        QueueName: queueName("policy-invalid-create"),
        Attributes: { Policy: policy },
      }),
    );
    expectError(created, AwsInvalidInputError, invalidPolicy);
    expect(created.message, policy).toBe(
      "Invalid value for the parameter Policy.",
    );
  }
  expect((await attributes(url)).Policy).toBe(policyWith(arn));
});

test("a Policy statement without Resource is refused with InvalidAttributeValue that names the missing field", async () => {
  const { url } = await newQueue("policy-no-resource");
  const policy = JSON.stringify({
    Version: "2012-10-17",
    Statement: [{ Effect: "Allow", Principal: "*", Action: "sqs:SendMessage" }],
  });
  const error = await failure(setPolicy(url, policy));
  expectError(error, AwsInvalidInputError, invalidPolicy);
  expect(error.message).toBe(
    "Invalid value for the parameter Policy. Reason: Missing required field Resource.",
  );
});

test("SetQueueAttributes refuses a Policy statement with two Resources, or a non-SQS Action, with InvalidParameterValue", async () => {
  const { url, account, arn } = await newQueue("policy-param");
  const twoResources = policyWith(arn, {
    Resource: [`arn:aws:sqs:${region}:${account}:other`, arn],
  });
  const many = await failure(setPolicy(url, twoResources));
  expectError(many, AwsInvalidInputError, {
    code: "InvalidParameterValue",
    status: 400,
  });
  expect(many.message).toBe(
    `Value ${twoResources} for parameter Policy is invalid. Reason: Each statement in the policy should have exactly one resource..`,
  );
  const s3 = await failure(
    setPolicy(url, policyWith(arn, { Action: "s3:GetObject" })),
  );
  expectError(s3, AwsInvalidInputError, {
    code: "InvalidParameterValue",
    status: 400,
  });
  expect(s3.message).toBe(
    "Value s3:GetObject for parameter ActionName is invalid. Reason: Please refer to the appropriate WSDL for a list of valid actions.",
  );
  expect(await attributes(url)).not.toHaveProperty("Policy");
});
