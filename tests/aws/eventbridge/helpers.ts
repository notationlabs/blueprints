import { randomBytes } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import { EventBridge as AwsEventBridge } from "@aws-sdk/client-eventbridge";
import { SQS } from "@aws-sdk/client-sqs";
import { IAM } from "@aws-sdk/client-iam";
import {
  CreateKeyCommand,
  KMSClient,
  ScheduleKeyDeletionCommand,
} from "@aws-sdk/client-kms";
import {
  AssumeRoleCommand,
  GetCallerIdentityCommand,
  STSClient,
} from "@aws-sdk/client-sts";
import { afterAll } from "vitest";
import {
  AwsError,
  AwsNetworkError,
  EventBridge,
  type CreateEventBusInput,
  type PutRuleInput,
} from "../../../blueprints/aws/eventbridge/index.ts";

export const region = process.env.AWS_REGION!;
export const eb = new EventBridge({ region });
// The AWS SDK clients, for the calls that no blueprint describes and for the
// clean-up, which must not depend on the blueprints' error entries.
export const sdk = new AwsEventBridge({ region });
export const sqs = new SQS({ region });

// A name that no other run uses.
export function name(label: string): string {
  return `bp-${label}-${randomBytes(4).toString("hex")}`;
}

let account: Promise<string> | undefined;
// The ID of the test account.
export function accountId(): Promise<string> {
  account ??= new STSClient({ region })
    .send(new GetCallerIdentityCommand({}))
    .then(({ Account }) => Account!);
  return account;
}

// Awaits a call that must fail and returns the error that AWS answered with,
// as the call threw it: an AwsError, of the class of the kind of the
// blueprint error that it matched. Throws any other error, such as an
// AwsNetworkError, and fails when the call succeeds.
export async function failure(promise: Promise<unknown>): Promise<AwsError> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof AwsError && !(error instanceof AwsNetworkError)) {
      return error;
    }
    throw error;
  }
  throw new Error("expected the call to fail, but it succeeded");
}

// The client returns the SDK's response as it is. Its output types leave out
// the SDK's `$metadata`, which these read.
export function withoutMetadata<T extends object>(response: T): T {
  const { $metadata, ...rest } = response as T & { $metadata?: unknown };
  return rest as T;
}

const isNotFound = (error: unknown) =>
  (error as { name?: string }).name === "ResourceNotFoundException";

// Retries a clean-up call while EventBridge answers that another change is
// in progress.
async function retrying(call: () => Promise<unknown>): Promise<void> {
  for (let attempt = 0; ; attempt++) {
    try {
      await call();
      return;
    } catch (error) {
      if (isNotFound(error)) return;
      const code = (error as { name?: string }).name;
      if (
        attempt < 10 &&
        (code === "ConcurrentModificationException" ||
          code === "ThrottlingException")
      ) {
        await sleep(1000);
        continue;
      }
      throw error;
    }
  }
}

// Removes every target of a rule that the test created, and deletes the rule.
// Ignores a rule or a bus that doesn't exist.
export async function destroyRule(
  Name: string,
  EventBusName?: string,
): Promise<void> {
  await retrying(async () => {
    const ids: string[] = [];
    let NextToken: string | undefined;
    do {
      const page = await sdk.listTargetsByRule({
        Rule: Name,
        EventBusName,
        NextToken,
      });
      ids.push(...(page.Targets ?? []).map((target) => target.Id!));
      NextToken = page.NextToken;
    } while (NextToken);
    for (let i = 0; i < ids.length; i += 100) {
      await sdk.removeTargets({
        Rule: Name,
        EventBusName,
        Ids: ids.slice(i, i + 100),
      });
    }
    await sdk.deleteRule({ Name, EventBusName });
  });
}

// Deletes a bus that the test created, and first the rules on it, each of
// which the test created too, since the bus is the test's own. Ignores a bus
// that doesn't exist.
export async function destroyBus(Name: string): Promise<void> {
  let NextToken: string | undefined;
  const rules: string[] = [];
  try {
    do {
      const page = await sdk.listRules({ EventBusName: Name, NextToken });
      rules.push(...(page.Rules ?? []).map((rule) => rule.Name!));
      NextToken = page.NextToken;
    } while (NextToken);
  } catch (error) {
    if (isNotFound(error)) return;
    throw error;
  }
  for (const rule of rules) await destroyRule(rule, Name);
  await retrying(() => sdk.deleteEventBus({ Name }));
}

// Registers an afterAll that deletes every bus that the returned function
// creates. The returned function creates a bus with a new name and the
// input's other values, and returns its name and CreateEventBus's answer.
// `track` registers a bus that a test created itself.
export function buses() {
  const names: string[] = [];
  afterAll(async () => {
    for (const Name of names) await destroyBus(Name);
  });
  const create = async (
    label: string,
    input: Partial<CreateEventBusInput> = {},
  ) => {
    const Name = input.Name ?? name(label);
    names.push(Name);
    const created = await eb.createEventBus({ ...input, Name });
    return { Name, ...created };
  };
  create.track = (Name: string) => names.push(Name);
  return create;
}

// Registers an afterAll that removes the targets of every rule that the
// returned function creates, and deletes the rule. The returned function puts
// a new rule with a new name, on the default bus unless the input names a
// bus, with an event pattern unless the input has a pattern or a schedule.
// `track` registers a rule that a test created itself.
export function rules() {
  const created: Array<{ Name: string; EventBusName?: string }> = [];
  afterAll(async () => {
    for (const { Name, EventBusName } of created) {
      await destroyRule(Name, EventBusName);
    }
  });
  const create = async (label: string, input: Partial<PutRuleInput> = {}) => {
    const Name = input.Name ?? name(label);
    created.push({ Name, EventBusName: input.EventBusName });
    const pattern =
      input.EventPattern === undefined && input.ScheduleExpression === undefined
        ? { EventPattern: testPattern }
        : {};
    const answer = await eb.putRule({ ...pattern, ...input, Name });
    return { Name, ...answer };
  };
  create.track = (Name: string, EventBusName?: string) =>
    created.push({ Name, EventBusName });
  return create;
}

// An event pattern that no event that AWS sends matches.
export const testPattern = JSON.stringify({ source: ["bp.test"] });

// Registers an afterAll that deletes every SQS queue that the returned
// function creates. The returned function creates a queue with a new name,
// a FIFO queue when `fifo` is set, and returns its URL and ARN.
export function queues() {
  const urls: string[] = [];
  afterAll(async () => {
    for (const QueueUrl of urls) {
      try {
        await sqs.deleteQueue({ QueueUrl });
      } catch (error) {
        const code = (error as { name?: string }).name;
        if (code !== "QueueDoesNotExist") throw error;
      }
    }
  });
  return async (label: string, fifo = false) => {
    const QueueName = name(label) + (fifo ? ".fifo" : "");
    const { QueueUrl } = await sqs.createQueue({
      QueueName,
      Attributes: fifo ? { FifoQueue: "true" } : {},
    });
    urls.push(QueueUrl!);
    const { Attributes } = await sqs.getQueueAttributes({
      QueueUrl,
      AttributeNames: ["QueueArn"],
    });
    return { url: QueueUrl!, arn: Attributes!.QueueArn! };
  };
}

// The aws/eventbridge/rule entry of a value that the rule's calls refuse.
export const ruleValidation = {
  kind: "invalid input",
  code: "ValidationException",
  status: 400,
};

// The aws/eventbridge/rule entry of a rule or a bus that doesn't exist.
export const ruleNotFound = {
  kind: "not found",
  code: "ResourceNotFoundException",
  status: 400,
};

const kms = new KMSClient({ region });

// Registers an afterAll that schedules the deletion of every KMS key that the
// returned function creates. The returned function creates a symmetric key
// whose policy gives the account root full access and, when set, lets
// EventBridge (`eventBridge`) and the test's own credentials (`caller`) use
// the key as an event bus's key needs. The test user has no identity policy
// allowing KMS, so the key policy names it directly. Returns the key's ID and
// ARN.
export function kmsKeys() {
  const ids: string[] = [];
  afterAll(async () => {
    for (const KeyId of ids) {
      try {
        await kms.send(
          new ScheduleKeyDeletionCommand({ KeyId, PendingWindowInDays: 7 }),
        );
      } catch (error) {
        const code = (error as { name?: string }).name;
        if (code !== "KMSInvalidStateException") throw error;
      }
    }
  });
  return async (options: { eventBridge: boolean; caller: boolean }) => {
    const account = await accountId();
    const statements: object[] = [
      {
        Sid: "root",
        Effect: "Allow",
        Principal: { AWS: `arn:aws:iam::${account}:root` },
        Action: "kms:*",
        Resource: "*",
      },
    ];
    if (options.eventBridge) {
      statements.push({
        Sid: "eventbridge",
        Effect: "Allow",
        Principal: { Service: "events.amazonaws.com" },
        Action: ["kms:DescribeKey", "kms:GenerateDataKey", "kms:Decrypt"],
        Resource: "*",
      });
    }
    if (options.caller) {
      const { Arn } = await sts.send(new GetCallerIdentityCommand({}));
      statements.push({
        Sid: "caller",
        Effect: "Allow",
        Principal: { AWS: Arn },
        Action: [
          "kms:DescribeKey",
          "kms:GenerateDataKeyWithoutPlaintext",
          "kms:Decrypt",
          "kms:Encrypt",
          "kms:ReEncryptFrom",
          "kms:ReEncryptTo",
        ],
        Resource: "*",
      });
    }
    const { KeyMetadata } = await kms.send(
      new CreateKeyCommand({
        Description: "blueprints aws/eventbridge test",
        Policy: JSON.stringify({
          Version: "2012-10-17",
          Statement: statements,
        }),
      }),
    );
    ids.push(KeyMetadata!.KeyId!);
    return { id: KeyMetadata!.KeyId!, arn: KeyMetadata!.Arn! };
  };
}

const sts = new STSClient({ region });
const iam = new IAM({ region });

// The session name of the clients that `assumedClient` returns.
export const sessionName = "bp-denied";

// Registers an afterAll that deletes the IAM role of every client that the
// returned function makes. The returned function creates a role with a new
// name, which the test's own credentials can assume, with `policy` as its
// inline policy when it is given, and returns an EventBridge client of a
// session of it, with the role's name. The test user has no identity policy
// allowing sts:AssumeRole, so the trust policy names it directly.
export function assumedClients() {
  const roles: string[] = [];
  afterAll(async () => {
    for (const RoleName of roles) {
      try {
        await iam.deleteRolePolicy({ RoleName, PolicyName: "bp-allowed" });
      } catch (error) {
        const code = (error as { name?: string }).name;
        if (code !== "NoSuchEntityException") throw error;
      }
      await iam.deleteRole({ RoleName });
    }
  });
  return async (label: string, policy?: object) => {
    const caller = await sts.send(new GetCallerIdentityCommand({}));
    const RoleName = name(label);
    await iam.createRole({
      RoleName,
      AssumeRolePolicyDocument: JSON.stringify({
        Version: "2012-10-17",
        Statement: [
          {
            Effect: "Allow",
            Principal: { AWS: caller.Arn! },
            Action: "sts:AssumeRole",
          },
        ],
      }),
    });
    roles.push(RoleName);
    if (policy) {
      await iam.putRolePolicy({
        RoleName,
        PolicyName: "bp-allowed",
        PolicyDocument: JSON.stringify(policy),
      });
    }
    // A new role takes a few seconds to become assumable.
    const started = Date.now();
    for (;;) {
      try {
        const { Credentials } = await sts.send(
          new AssumeRoleCommand({
            RoleArn: `arn:aws:iam::${caller.Account}:role/${RoleName}`,
            RoleSessionName: sessionName,
          }),
        );
        const client = new EventBridge({
          region,
          credentials: {
            accessKeyId: Credentials!.AccessKeyId!,
            secretAccessKey: Credentials!.SecretAccessKey!,
            sessionToken: Credentials!.SessionToken!,
          },
        });
        return { client, role: RoleName, account: caller.Account! };
      } catch (error) {
        if (Date.now() - started > 60_000) throw error;
        await sleep(3000);
      }
    }
  };
}
