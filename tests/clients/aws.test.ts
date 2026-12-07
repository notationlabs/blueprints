import {
  CloudWatchLogsClient,
  PutRetentionPolicyCommand,
  ResourceNotFoundException,
} from "@aws-sdk/client-cloudwatch-logs";
import type {
  CreateLogGroupCommandInput,
  DescribeLogGroupsCommandInput,
  ListLogGroupsCommandInput,
  DeleteLogGroupCommandInput,
  PutRetentionPolicyCommandInput,
  DeleteRetentionPolicyCommandInput,
  AssociateKmsKeyCommandInput,
  DisassociateKmsKeyCommandInput,
  TagResourceCommandInput,
  UntagResourceCommandInput,
  ListTagsForResourceCommandInput,
  PutLogGroupDeletionProtectionCommandInput,
  PutBearerTokenAuthenticationCommandInput,
  PutDataProtectionPolicyCommandInput,
  GetDataProtectionPolicyCommandInput,
  DeleteDataProtectionPolicyCommandInput,
  PutIndexPolicyCommandInput,
  DescribeIndexPoliciesCommandInput,
  DeleteIndexPolicyCommandInput,
  PutTransformerCommandInput,
  GetTransformerCommandInput,
  DeleteTransformerCommandInput,
  PutResourcePolicyCommandInput,
  DescribeResourcePoliciesCommandInput,
  DeleteResourcePolicyCommandInput,
} from "@aws-sdk/client-cloudwatch-logs";
import { afterEach, expect, expectTypeOf, test, vi } from "vitest";
import { errorMetadata, matchError } from "@notation/blueprints-core";
import {
  AwsError,
  AwsNetworkError,
  CloudWatchLogs,
} from "../../blueprints/aws/cloudwatch-logs/index.ts";
import type {
  CreateLogGroupInput,
  DescribeLogGroupsInput,
  ListLogGroupsInput,
  DeleteLogGroupInput,
  PutRetentionPolicyInput,
  DeleteRetentionPolicyInput,
  AssociateKmsKeyInput,
  DisassociateKmsKeyInput,
  TagResourceInput,
  UntagResourceInput,
  ListTagsForResourceInput,
  PutLogGroupDeletionProtectionInput,
  PutBearerTokenAuthenticationInput,
  PutDataProtectionPolicyInput,
  GetDataProtectionPolicyInput,
  DeleteDataProtectionPolicyInput,
  PutIndexPolicyInput,
  DescribeIndexPoliciesInput,
  DeleteIndexPolicyInput,
  PutTransformerInput,
  GetTransformerInput,
  DeleteTransformerInput,
  PutResourcePolicyInput,
  DescribeResourcePoliciesInput,
  DeleteResourcePolicyInput,
} from "../../blueprints/aws/cloudwatch-logs/index.ts";

// An error as the AWS SDK throws it: its code in `name`, and its status in
// `$metadata`.
function sdkError(name: string, status: number, message: string) {
  return Object.assign(new Error(message), {
    name,
    $fault: "client",
    $metadata: { httpStatusCode: status, requestId: "r" },
  });
}

// The SDK clients' `send`, which a test answers in place of AWS.
const send = vi.spyOn(CloudWatchLogsClient.prototype, "send");
afterEach(() => send.mockReset());

// A client whose calls answer with `answer`.
function stubbed(answer: () => Promise<unknown>) {
  send.mockImplementation(answer as never);
  return new CloudWatchLogs({ region: "us-east-1" });
}

const BUSY =
  "A conflicting operation is currently in progress against this resource. Please try again.";

test("each method's input is an input of the SDK's command", () => {
  expectTypeOf<CreateLogGroupInput>().toExtend<CreateLogGroupCommandInput>();
  expectTypeOf<DescribeLogGroupsInput>().toExtend<DescribeLogGroupsCommandInput>();
  expectTypeOf<ListLogGroupsInput>().toExtend<ListLogGroupsCommandInput>();
  expectTypeOf<DeleteLogGroupInput>().toExtend<DeleteLogGroupCommandInput>();
  expectTypeOf<PutRetentionPolicyInput>().toExtend<PutRetentionPolicyCommandInput>();
  expectTypeOf<DeleteRetentionPolicyInput>().toExtend<DeleteRetentionPolicyCommandInput>();
  expectTypeOf<AssociateKmsKeyInput>().toExtend<AssociateKmsKeyCommandInput>();
  expectTypeOf<DisassociateKmsKeyInput>().toExtend<DisassociateKmsKeyCommandInput>();
  expectTypeOf<TagResourceInput>().toExtend<TagResourceCommandInput>();
  expectTypeOf<UntagResourceInput>().toExtend<UntagResourceCommandInput>();
  expectTypeOf<ListTagsForResourceInput>().toExtend<ListTagsForResourceCommandInput>();
  expectTypeOf<PutLogGroupDeletionProtectionInput>().toExtend<PutLogGroupDeletionProtectionCommandInput>();
  expectTypeOf<PutBearerTokenAuthenticationInput>().toExtend<PutBearerTokenAuthenticationCommandInput>();
  expectTypeOf<PutDataProtectionPolicyInput>().toExtend<PutDataProtectionPolicyCommandInput>();
  expectTypeOf<GetDataProtectionPolicyInput>().toExtend<GetDataProtectionPolicyCommandInput>();
  expectTypeOf<DeleteDataProtectionPolicyInput>().toExtend<DeleteDataProtectionPolicyCommandInput>();
  expectTypeOf<PutIndexPolicyInput>().toExtend<PutIndexPolicyCommandInput>();
  expectTypeOf<DescribeIndexPoliciesInput>().toExtend<DescribeIndexPoliciesCommandInput>();
  expectTypeOf<DeleteIndexPolicyInput>().toExtend<DeleteIndexPolicyCommandInput>();
  expectTypeOf<PutTransformerInput>().toExtend<PutTransformerCommandInput>();
  expectTypeOf<GetTransformerInput>().toExtend<GetTransformerCommandInput>();
  expectTypeOf<DeleteTransformerInput>().toExtend<DeleteTransformerCommandInput>();
  expectTypeOf<PutResourcePolicyInput>().toExtend<PutResourcePolicyCommandInput>();
  expectTypeOf<DescribeResourcePoliciesInput>().toExtend<DescribeResourcePoliciesCommandInput>();
  expectTypeOf<DeleteResourcePolicyInput>().toExtend<DeleteResourcePolicyCommandInput>();
});

test("each method sends its input as the SDK's command of the same name, with its options, and returns the SDK's answer", async () => {
  const logs = stubbed(async () => ({ $metadata: {} }));
  const abortSignal = new AbortController().signal;
  const input = { logGroupName: "g", retentionInDays: 7 } as const;
  expect(await logs.putRetentionPolicy(input, { abortSignal })).toEqual({
    $metadata: {},
  });
  const [command, options] = send.mock.calls[0]!;
  expect(command).toBeInstanceOf(PutRetentionPolicyCommand);
  expect(command.input).toEqual(input);
  expect(options).toEqual({ abortSignal });
});

test("a client sends to the endpoint, with the credentials, that its options give", async () => {
  const logs = new CloudWatchLogs({
    region: "eu-west-2",
    endpoint: "http://127.0.0.1:1",
    credentials: { accessKeyId: "AKID", secretAccessKey: "secret" },
  });
  const error = await logs
    .deleteLogGroup({ logGroupName: "g" })
    .catch((e: unknown) => e);
  // Nothing listens on port 1, so the request fails before AWS answers.
  expect(error).toBeInstanceOf(AwsNetworkError);
  expect(((error as Error).cause as NodeJS.ErrnoException).code).toBe(
    "ECONNREFUSED",
  );
  expect(errorMetadata(error)).toEqual({
    provider: "AWS",
    service: "cloudwatch-logs",
    call: "DeleteLogGroup",
    command: "DeleteLogGroupCommand",
  });
});

test("a client gives the SDK client only the options that ClientOptions names", async () => {
  send.mockImplementation(async function (this: CloudWatchLogsClient) {
    return this.config;
  } as never);
  const options = { region: "eu-west-2", maxAttempts: 7, client: "x" };
  const logs = new CloudWatchLogs(options);
  const config = (await logs.deleteLogGroup({
    logGroupName: "g",
  })) as unknown as CloudWatchLogsClient["config"] & { client?: unknown };
  expect(await config.region()).toBe("eu-west-2");
  expect(await config.maxAttempts()).not.toBe(7);
  expect(config.client).toBeUndefined();
});

test("an error that AWS answers with is thrown as an AwsError, with the call's blueprint error and details, and the SDK's error as its cause", async () => {
  const thrown = sdkError("OperationAbortedException", 400, BUSY);
  const logs = stubbed(async () => {
    throw thrown;
  });
  const error = await logs
    .putRetentionPolicy({ logGroupName: "g", retentionInDays: 7 })
    .catch((e: unknown) => e);

  expect(error).toBeInstanceOf(AwsError);
  const aws = error as AwsError;
  expect(aws.name).toBe("AwsError");
  expect(aws.message).toBe(BUSY);
  expect(aws.code).toBe("OperationAbortedException");
  expect(aws.status).toBe(400);
  expect(aws.call).toBe("PutRetentionPolicy");
  expect(aws.cause).toBe(thrown);
  const entry = {
    kind: "retry",
    code: "OperationAbortedException",
    status: 400,
    message: BUSY,
  };
  expect(aws.matched).toEqual(entry);
  expect(matchError(error, logs.putRetentionPolicy)).toEqual(entry);
  expect(matchError(error, logs.putResourcePolicy)).toBeUndefined();
  const metadata = {
    provider: "AWS",
    service: "cloudwatch-logs",
    call: "PutRetentionPolicy",
    command: "PutRetentionPolicyCommand",
    code: "OperationAbortedException",
    status: 400,
  };
  expect(aws.metadata).toEqual(metadata);
  expect(errorMetadata(error)).toEqual(metadata);
  // The SDK's error is left as it was.
  expect(Object.keys(thrown)).toEqual(["name", "$fault", "$metadata"]);
});

test("the same answer matches each call's own entry", async () => {
  const logs = stubbed(async () => {
    throw sdkError("OperationAbortedException", 400, BUSY);
  });
  const error = await logs
    .putResourcePolicy({ resourceArn: "arn" })
    .catch((e: unknown) => e);
  expect(matchError(error, logs.putResourcePolicy)?.kind).toBe("refused");
});

test("the SDK's class of an error is its cause's", async () => {
  const logs = stubbed(async () => {
    throw new ResourceNotFoundException({
      message: "The specified log group does not exist.",
      $metadata: { httpStatusCode: 400 },
    });
  });
  const error = await logs
    .deleteLogGroup({ logGroupName: "g" })
    .catch((e: unknown) => e);
  expect(error).toBeInstanceOf(AwsError);
  expect((error as AwsError).cause).toBeInstanceOf(ResourceNotFoundException);
  expect((error as AwsError).code).toBe("ResourceNotFoundException");
  expect(matchError(error, logs.deleteLogGroup)?.kind).toBe("not found");
});

test("an error without an answer from AWS is thrown as an AwsNetworkError, with the call's details and no code or status", async () => {
  const thrown = Object.freeze(new Error("Could not load credentials"));
  const logs = stubbed(async () => {
    throw thrown;
  });
  const error = await logs
    .deleteLogGroup({ logGroupName: "g" })
    .catch((e: unknown) => e);
  expect(error).toBeInstanceOf(AwsNetworkError);
  expect((error as AwsNetworkError).message).toBe(
    "DeleteLogGroup failed before AWS answered: Could not load credentials",
  );
  expect((error as AwsNetworkError).cause).toBe(thrown);
  expect(matchError(error, logs.deleteLogGroup)).toBeUndefined();
  expect(errorMetadata(error)).toEqual({
    provider: "AWS",
    service: "cloudwatch-logs",
    call: "DeleteLogGroup",
    command: "DeleteLogGroupCommand",
  });
});

test("calls that the SDK rejects with the same error each throw their own, with their own call", async () => {
  // A credentials function that shares one attempt between calls, so that
  // both calls reject with its error.
  let pending: Promise<never> | undefined;
  const shared = new Error("Could not load credentials");
  const logs = new CloudWatchLogs({
    region: "us-east-1",
    endpoint: "http://127.0.0.1:1",
    credentials: () => (pending ??= Promise.reject(shared)),
  });
  const [created, deleted] = await Promise.all([
    logs.createLogGroup({ logGroupName: "g" }).catch((e: unknown) => e),
    logs.deleteLogGroup({ logGroupName: "g" }).catch((e: unknown) => e),
  ]);
  expect(created).toBeInstanceOf(AwsNetworkError);
  expect(deleted).toBeInstanceOf(AwsNetworkError);
  expect(created).not.toBe(deleted);
  expect((created as Error).cause).toBe(shared);
  expect((deleted as Error).cause).toBe(shared);
  expect(errorMetadata(created)?.call).toBe("CreateLogGroup");
  expect(errorMetadata(deleted)?.call).toBe("DeleteLogGroup");
  expect(errorMetadata(shared)).toBeUndefined();
});

test("a call that its signal stops throws the SDK's AbortError as it is", async () => {
  const logs = new CloudWatchLogs({
    region: "us-east-1",
    endpoint: "http://127.0.0.1:1",
    credentials: { accessKeyId: "AKID", secretAccessKey: "secret" },
  });
  const reason = new Error("stopped");
  const abortSignal = AbortSignal.abort(reason);
  const errors = await Promise.all([
    logs
      .deleteLogGroup({ logGroupName: "g" }, { abortSignal })
      .catch((e: unknown) => e),
    logs
      .createLogGroup({ logGroupName: "g" }, { abortSignal })
      .catch((e: unknown) => e),
  ]);
  for (const error of errors) {
    expect((error as Error).name).toBe("AbortError");
    expect((error as Error).cause).toBe(reason);
    expect(matchError(error)).toBeUndefined();
    expect(errorMetadata(error)).toBeUndefined();
  }
  expect(Object.keys(reason)).toEqual([]);
});
