import { randomBytes } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import { afterAll, beforeAll, expect, test } from "vitest";
import {
  CreateRoleCommand,
  DeleteRoleCommand,
  DeleteRolePolicyCommand,
  IAMClient,
  PutRolePolicyCommand,
} from "@aws-sdk/client-iam";
import {
  AssumeRoleCommand,
  GetCallerIdentityCommand,
  STSClient,
} from "@aws-sdk/client-sts";
import {
  AwsError,
  AwsNotFoundError,
  AwsPermissionError,
  SQS,
} from "../../../../blueprints/aws/sqs/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  failure,
  missingQueue,
  queueName,
  queues,
  region,
  sqs,
  urlOfName,
} from "./helpers.ts";

const iam = new IAMClient({ region });
const sts = new STSClient({ region });
const sessionName = "bp-denied";
const made = queues();
// Each role, with whether it has the inline policy `allow`.
const roles: { name: string; policy: boolean }[] = [];
let account: string;
let callerArn: string;
let denied: { client: SQS; role: string };
let existing: string;

// Makes a role that the test user may assume, with `policy` as its only
// policy, and returns a client that calls as it.
async function assumable(label: string, policy?: object) {
  const name = `bp-sqs-${label}-${randomBytes(4).toString("hex")}`;
  // The trust policy names the test user itself. Trusting the account root
  // is not enough: the test user has no identity policy allowing sts:AssumeRole.
  await iam.send(
    new CreateRoleCommand({
      RoleName: name,
      AssumeRolePolicyDocument: JSON.stringify({
        Version: "2012-10-17",
        Statement: [
          {
            Effect: "Allow",
            Principal: { AWS: callerArn },
            Action: "sts:AssumeRole",
          },
        ],
      }),
    }),
  );
  const role = { name, policy: false };
  roles.push(role);
  if (policy) {
    await iam.send(
      new PutRolePolicyCommand({
        RoleName: name,
        PolicyName: "allow",
        PolicyDocument: JSON.stringify(policy),
      }),
    );
    role.policy = true;
  }
  // A new role takes a few seconds to become assumable.
  const started = Date.now();
  for (;;) {
    try {
      const { Credentials } = await sts.send(
        new AssumeRoleCommand({
          RoleArn: `arn:aws:iam::${account}:role/${name}`,
          RoleSessionName: sessionName,
        }),
      );
      const client = new SQS({
        region,
        credentials: {
          accessKeyId: Credentials!.AccessKeyId!,
          secretAccessKey: Credentials!.SecretAccessKey!,
          sessionToken: Credentials!.SessionToken!,
        },
      });
      return { client, role: name };
    } catch (error) {
      if (Date.now() - started > 60_000) throw error;
      await sleep(3000);
    }
  }
}

beforeAll(async () => {
  const caller = await sts.send(new GetCallerIdentityCommand({}));
  account = caller.Account!;
  callerArn = caller.Arn!;
  denied = await assumable("denied");
  existing = await made.create({
    QueueName: queueName("perm"),
    tags: { a: "1" },
  });
}, 90_000);

afterAll(async () => {
  await made.destroyAll();
  for (const role of roles) {
    if (role.policy)
      await iam.send(
        new DeleteRolePolicyCommand({
          RoleName: role.name,
          PolicyName: "allow",
        }),
      );
    await iam.send(new DeleteRoleCommand({ RoleName: role.name }));
  }
});

// The blueprint's AccessDenied entry, which every call can return.
const accessDenied = {
  code: "AccessDenied",
  status: 403,
  message:
    "User: {principal_arn} is not authorized to perform: {action} on resource: {resource_arn} because no identity-based policy allows the {action} action",
};

// The message that refuses `role` the action on the queue `name` ("" for the
// account itself). SQS writes the action in lower case.
function deniedMessage(role: string, action: string, name: string) {
  return (
    `User: arn:aws:sts::${account}:assumed-role/${role}/${sessionName} is not authorized to perform: ` +
    `sqs:${action} on resource: arn:aws:sqs:${region}:${account}:${name} ` +
    `because no identity-based policy allows the sqs:${action} action`
  );
}

function expectDenied(error: AwsError, action: string, name: string) {
  expectError(error, AwsPermissionError, accessDenied);
  expect(error.message).toBe(deniedMessage(denied.role, action, name));
}

async function expectMissing(name: string) {
  expectError(
    await failure(sqs.getQueueUrl({ QueueName: name })),
    AwsNotFoundError,
    missingQueue,
  );
}

test("a principal with no sqs permissions is refused CreateQueue with AccessDenied (403), and no queue is made", async () => {
  const name = queueName("perm-create");
  const error = await failure(denied.client.createQueue({ QueueName: name }));
  expectDenied(error, "createqueue", name);
  await expectMissing(name);
});

test("a principal with no sqs permissions is refused GetQueueAttributes, SetQueueAttributes, DeleteQueue, TagQueue, UntagQueue and ListQueueTags on a queue with AccessDenied (403), and none of them apply", async () => {
  const QueueUrl = existing;
  const name = existing.split("/").at(-1)!;
  const { client } = denied;
  expectDenied(
    await failure(
      client.getQueueAttributes({ QueueUrl, AttributeNames: ["All"] }),
    ),
    "getqueueattributes",
    name,
  );
  expectDenied(
    await failure(
      client.setQueueAttributes({
        QueueUrl,
        Attributes: { DelaySeconds: "7" },
      }),
    ),
    "setqueueattributes",
    name,
  );
  expectDenied(
    await failure(client.deleteQueue({ QueueUrl })),
    "deletequeue",
    name,
  );
  expectDenied(
    await failure(client.tagQueue({ QueueUrl, Tags: { b: "2" } })),
    "tagqueue",
    name,
  );
  expectDenied(
    await failure(client.untagQueue({ QueueUrl, TagKeys: ["a"] })),
    "untagqueue",
    name,
  );
  expectDenied(
    await failure(client.listQueueTags({ QueueUrl })),
    "listqueuetags",
    name,
  );
  const { Attributes } = await sqs.getQueueAttributes({
    QueueUrl,
    AttributeNames: ["DelaySeconds"],
  });
  expect(Attributes).toEqual({ DelaySeconds: "0" });
  expect((await sqs.listQueueTags({ QueueUrl })).Tags).toEqual({ a: "1" });
});

test("a principal with no sqs permissions is refused ListQueues with AccessDenied (403) on the account's resource, which ends in a colon", async () => {
  expectDenied(await failure(denied.client.listQueues({})), "listqueues", "");
});

test("a principal with no sqs permissions is refused GetQueueUrl on a queue that exists with QueueDoesNotExist (400) and a message that adds 'or you do not have access to it'", async () => {
  const name = existing.split("/").at(-1)!;
  expectError(
    await failure(denied.client.getQueueUrl({ QueueName: name })),
    AwsPermissionError,
    {
      code: "QueueDoesNotExist",
      status: 400,
      message:
        "The specified queue does not exist or you do not have access to it.",
    },
  );
});

test("a principal with no sqs permissions is told QueueDoesNotExist, not AccessDenied, by GetQueueUrl and GetQueueAttributes for a queue that doesn't exist", async () => {
  const name = queueName("perm-missing");
  expectError(
    await failure(denied.client.getQueueUrl({ QueueName: name })),
    AwsNotFoundError,
    missingQueue,
  );
  expectError(
    await failure(
      denied.client.getQueueAttributes({
        QueueUrl: urlOfName(existing, name),
        AttributeNames: ["All"],
      }),
    ),
    AwsNotFoundError,
    missingQueue,
  );
});

test("a principal allowed sqs:CreateQueue but not sqs:TagQueue is refused CreateQueue with tags with AccessDenied (403) for sqs:tagqueue, and no queue is made", async () => {
  const creator = await assumable("create-only", {
    Version: "2012-10-17",
    Statement: [{ Effect: "Allow", Action: "sqs:CreateQueue", Resource: "*" }],
  });
  // Waits until the policy lets the role create a queue without tags, so
  // that the refusal below is for the tags.
  for (const started = Date.now(); ;) {
    const name = queueName("perm-untagged");
    try {
      made.track(
        (await creator.client.createQueue({ QueueName: name })).QueueUrl,
      );
      break;
    } catch (error) {
      if (Date.now() - started > 60_000) throw error;
      await sleep(2000);
    }
  }
  const name = queueName("perm-tagged");
  const error = await failure(
    creator.client.createQueue({ QueueName: name, tags: { a: "1" } }),
  );
  expectError(error, AwsPermissionError, accessDenied);
  expect(error.message).toBe(deniedMessage(creator.role, "tagqueue", name));
  await expectMissing(name);
}, 90_000);
