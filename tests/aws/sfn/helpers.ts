import { randomUUID } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import { IAM, NoSuchEntityException } from "@aws-sdk/client-iam";
import { STS } from "@aws-sdk/client-sts";
import { afterEach, expect } from "vitest";
import {
  AwsError,
  AwsNetworkError,
  AwsInvalidInputError,
  AwsNotFoundError,
  AwsPermissionError,
  StepFunctions,
  type CreateActivityInput,
  type CreateStateMachineInput,
  type CreateStateMachineAliasInput,
  type PublishStateMachineVersionInput,
  type StartExecutionInput,
  type UpdateStateMachineInput,
} from "../../../blueprints/aws/sfn/index.ts";
import { fixtures } from "../fixtures.ts";
import { expectError } from "../../helpers.ts";

export const region = process.env.AWS_REGION!;
export const client = new StepFunctions({ region, requestTimeout: 75_000 });
export const iam = new IAM({ region });
export const name = () => "bp-sfn-" + randomUUID();

export async function account() {
  return (await new STS({ region }).getCallerIdentity({})).Account!;
}

export function definition(state: object) {
  return JSON.stringify({ StartAt: "Work", States: { Work: state } });
}

export const pass = definition({ Type: "Pass", End: true });
export const wait = definition({ Type: "Wait", Seconds: 60, End: true });
export const fail = definition({
  Type: "Fail",
  Error: "TestError",
  Cause: "Test failure",
});

export async function failure(call: Promise<unknown>) {
  try {
    await call;
  } catch (error) {
    if (error instanceof AwsError && !(error instanceof AwsNetworkError))
      return error;
    throw error;
  }
  throw new Error("AWS accepted the request");
}

export async function invalid(
  call: Promise<unknown>,
  code: string,
  message?: string,
) {
  const error = await failure(call);
  expectError(error, AwsInvalidInputError, { code, status: 400, message });
  return error;
}

export async function required(call: Promise<unknown>, path: string) {
  const value = ["definition", "taskToken", "output"].includes(path)
    ? "Value"
    : "Value null";
  await invalid(
    call,
    "ValidationException",
    "1 validation error detected: " +
      value +
      " at '" +
      path +
      "' failed to satisfy constraint: Member must not be null",
  );
}

export async function badToken(call: Promise<unknown>) {
  await invalid(call, "InvalidToken", "Invalid Token: 'Invalid token'");
}

export function route(stateMachineVersionArn: string, weight = 100) {
  return { stateMachineVersionArn, weight };
}

export async function missing(call: Promise<unknown>, code: string) {
  expectError(await failure(call), AwsNotFoundError, { code, status: 400 });
}

export async function until<T>(
  read: () => Promise<T>,
  done: (result: T) => boolean,
  timeout = 45_000,
  interval = 800,
) {
  const end = Date.now() + timeout;
  for (;;) {
    const result = await read();
    if (done(result)) return result;
    if (Date.now() >= end)
      throw new Error(
        "Last read before timeout: " +
          JSON.stringify(result, (key, value) =>
            key === "taskToken" ? "[redacted]" : value,
          ),
      );
    await sleep(interval);
  }
}

async function summaries<Page extends { nextToken?: string }, Item>(
  arns: string[],
  read: (nextToken?: string) => Promise<Page>,
  items: (page: Page) => Item[],
  arn: (item: Item) => string,
) {
  return until(
    async () => {
      const wanted = new Set(arns);
      const matches: Item[] = [];
      const seen = new Set<string>();
      let nextToken: string | undefined;
      for (;;) {
        const page = await read(nextToken);
        for (const item of items(page)) {
          if (wanted.delete(arn(item))) matches.push(item);
        }
        nextToken = page.nextToken;
        if (!nextToken || !wanted.size) break;
        if (seen.has(nextToken)) throw new Error("Repeated pagination token");
        seen.add(nextToken);
      }
      return matches;
    },
    (results) => results.length === arns.length,
  );
}

export const stateMachineSummaries = (...arns: string[]) =>
  summaries(
    arns,
    (nextToken) => client.listStateMachines({ nextToken, maxResults: 0 }),
    (page) => page.stateMachines,
    (item) => item.stateMachineArn,
  );

export const activitySummaries = (...arns: string[]) =>
  summaries(
    arns,
    (nextToken) => client.listActivities({ nextToken, maxResults: 0 }),
    (page) => page.activities,
    (item) => item.activityArn,
  );

// Step Functions can take time to recognize a new session and its inline policy.
export async function authorized<T>(read: () => Promise<T>): Promise<T> {
  const result = await until(
    async () => {
      try {
        return await read();
      } catch (error) {
        if (
          (error instanceof AwsPermissionError &&
            error.code === "AccessDeniedException") ||
          (error instanceof AwsError &&
            error.code === "UnrecognizedClientException")
        )
          return undefined;
        throw error;
      }
    },
    (value) => value !== undefined,
  );
  return result!;
}

async function absent(read: () => Promise<unknown>, code: string) {
  await until(
    async () => {
      try {
        await read();
        return false;
      } catch (error) {
        if (error instanceof AwsError && error.code === code) return true;
        throw error;
      }
    },
    Boolean,
    180_000,
    1_500,
  );
}

export const machineGone = (stateMachineArn: string) =>
  absent(
    () =>
      client.describeStateMachine({
        stateMachineArn,
        includedData: "METADATA_ONLY",
      }),
    "StateMachineDoesNotExist",
  );
export const activityGone = (activityArn: string) =>
  absent(
    () => client.describeActivity({ activityArn }),
    "ActivityDoesNotExist",
  );
export const executionGone = (executionArn: string) =>
  absent(
    () => client.describeExecution({ executionArn }),
    "ExecutionDoesNotExist",
  );
export const aliasGone = (stateMachineAliasArn: string) =>
  absent(
    () => client.describeStateMachineAlias({ stateMachineAliasArn }),
    "ResourceNotFound",
  );

export async function execution(executionArn: string, status: string) {
  const result = await until(
    () => client.describeExecution({ executionArn }),
    (v) => v.status === status,
    90_000,
  );
  expect(result.status).toBe(status);
  return result;
}

export const tags = async (resourceArn: string) =>
  (await client.listTagsForResource({ resourceArn })).tags;

export async function roleGone(RoleName: string) {
  await until(async () => {
    try {
      await iam.getRole({ RoleName });
      return false;
    } catch (error) {
      if (error instanceof NoSuchEntityException) return true;
      throw error;
    }
  }, Boolean);
}

export function resources() {
  const record = fixtures();
  // An alias can move to a version published after it was created.
  // Remove aliases first, then release the other fixtures in reverse order.
  type Release = (previous: Promise<unknown>) => Promise<unknown>;
  const aliases: Release[] = [];
  const releases: Release[] = [];
  afterEach(() => {
    let previous: Promise<unknown> = Promise.resolve();
    // Each test can start cleanup independently. The file's fixture stack
    // awaits every original promise and reports failures, including early ones.
    for (const release of [
      ...aliases.splice(0),
      ...releases.splice(0).reverse(),
    ]) {
      previous = Promise.allSettled([release(previous)]);
    }
  });
  function register(
    id: string,
    remove: () => Promise<unknown>,
    queue = releases,
  ) {
    let result: Promise<unknown> | undefined;
    queue.push((previous) => {
      result = previous.then(() => remove());
      return result;
    });
    record(id, () => result ?? remove());
  }
  const tracked = new Set<string>();
  function own(id: string, remove: () => Promise<unknown>, queue = releases) {
    if (!tracked.has(id)) {
      register(id, remove, queue);
      tracked.add(id);
    }
  }
  async function provisionRole(trust: object, statements: object[]) {
    const RoleName = name();
    const { Role } = await iam.createRole({
      RoleName,
      AssumeRolePolicyDocument: JSON.stringify({
        Version: "2012-10-17",
        Statement: [{ Effect: "Allow", Action: "sts:AssumeRole", ...trust }],
      }),
    });
    own(Role!.Arn!, async () => {
      try {
        await iam.deleteRole({ RoleName });
      } catch (error) {
        if (!(error instanceof NoSuchEntityException)) throw error;
      }
      await roleGone(RoleName);
    });
    if (statements.length) {
      const PolicyName = "fixture";
      await iam.putRolePolicy({
        RoleName,
        PolicyName,
        PolicyDocument: JSON.stringify({
          Version: "2012-10-17",
          Statement: statements,
        }),
      });
      own(Role!.Arn! + "/" + PolicyName, () =>
        iam.deleteRolePolicy({ RoleName, PolicyName }),
      );
    }
    return Role!.Arn!;
  }
  async function role(statements: object[] = []) {
    return provisionRole(
      {
        Principal: { Service: "states.amazonaws.com" },
        Condition: { StringEquals: { "aws:SourceAccount": await account() } },
      },
      statements,
    );
  }
  async function caller(statements: object[] = []) {
    const sts = new STS({ region });
    const { Arn } = await sts.getCallerIdentity({});
    const RoleArn = await provisionRole(
      { Principal: { AWS: Arn } },
      statements,
    );
    const credentials = await until(async () => {
      try {
        const response = await sts.assumeRole({
          RoleArn,
          RoleSessionName: "sfn-test",
          DurationSeconds: 900,
        });
        return response.Credentials;
      } catch (error) {
        // The role's trust policy takes a few seconds to propagate.
        if (error instanceof Error && error.name === "AccessDenied")
          return undefined;
        throw error;
      }
    }, Boolean);
    return new StepFunctions({
      region,
      credentials: {
        accessKeyId: credentials!.AccessKeyId!,
        secretAccessKey: credentials!.SecretAccessKey!,
        sessionToken: credentials!.SessionToken!,
      },
    });
  }
  async function activity(
    input: CreateActivityInput = { name: name() },
    as = client,
  ) {
    const created = await as.createActivity(input);
    const { activityArn } = created;
    own(activityArn, async () => {
      await client.deleteActivity({ activityArn });
      await activityGone(activityArn);
    });
    return created;
  }
  function version(stateMachineVersionArn: string | undefined) {
    if (!stateMachineVersionArn) return;
    own(stateMachineVersionArn, async () => {
      await client.deleteStateMachineVersion({ stateMachineVersionArn });
      await machineGone(stateMachineVersionArn);
    });
  }
  function trackMachine(
    stateMachineArn: string,
    stateMachineVersionArn?: string,
  ) {
    own(stateMachineArn, async () => {
      await client.deleteStateMachine({ stateMachineArn });
      await machineGone(stateMachineArn);
    });
    version(stateMachineVersionArn);
  }
  async function create(input: CreateStateMachineInput, as = client) {
    const created = await as.createStateMachine(input);
    trackMachine(created.stateMachineArn, created.stateMachineVersionArn);
    return created;
  }
  async function machine(
    roleArn: string,
    settings: Partial<CreateStateMachineInput> = {},
  ) {
    return create({ name: name(), definition: pass, roleArn, ...settings });
  }
  async function update(input: UpdateStateMachineInput, as = client) {
    const response = await as.updateStateMachine(input);
    version(response.stateMachineVersionArn);
    return response;
  }
  async function publish(input: PublishStateMachineVersionInput) {
    const result = await client.publishStateMachineVersion(input);
    version(result.stateMachineVersionArn);
    return result;
  }
  async function alias(input: CreateStateMachineAliasInput) {
    const created = await client.createStateMachineAlias(input);
    const { stateMachineAliasArn } = created;
    own(
      stateMachineAliasArn,
      async () => {
        try {
          await client.deleteStateMachineAlias({ stateMachineAliasArn });
        } catch (error) {
          if (!(error instanceof AwsError && error.code === "ResourceNotFound"))
            throw error;
        }
        await aliasGone(stateMachineAliasArn);
      },
      aliases,
    );
    return created;
  }
  async function start(input: StartExecutionInput) {
    const created = await client.startExecution(input);
    trackExecution(created.executionArn);
    return created;
  }
  function trackExecution(executionArn: string) {
    // Express runs cannot be stopped. The test definitions finish on their own.
    if (executionArn.includes(":execution:")) {
      own(executionArn, async () => {
        try {
          const read = () =>
            client.describeExecution({
              executionArn,
              includedData: "METADATA_ONLY",
            });
          if ((await read()).status === "RUNNING")
            await client.stopExecution({ executionArn });
          await until(read, (x) => x.status !== "RUNNING");
        } catch (error) {
          if (!(
            error instanceof AwsError && error.code === "ExecutionDoesNotExist"
          ))
            throw error;
        }
      });
    }
  }
  return {
    register,
    role,
    caller,
    activity,
    create,
    machine,
    update,
    publish,
    alias,
    start,
    trackExecution,
    trackMachine,
  };
}
