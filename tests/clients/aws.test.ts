import {
  CloudWatchLogsClient,
  PutRetentionPolicyCommand,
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
import { CloudWatchLogs } from "../../blueprints/aws/cloudwatch-logs/index.ts";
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
  expect((error as NodeJS.ErrnoException).code).toBe("ECONNREFUSED");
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

test("an error that a call's blueprint lists is tagged with its entry and the call's details, and thrown as it is", async () => {
  const thrown = sdkError("OperationAbortedException", 400, BUSY);
  const logs = stubbed(async () => {
    throw thrown;
  });
  const error = await logs
    .putRetentionPolicy({ logGroupName: "g", retentionInDays: 7 })
    .catch((e: unknown) => e);

  expect(error).toBe(thrown);
  expect(thrown.message).toBe(BUSY);
  const entry = {
    kind: "retry",
    code: "OperationAbortedException",
    status: 400,
    message: BUSY,
  };
  expect(matchError(error, logs.putRetentionPolicy)).toEqual(entry);
  expect(matchError(error, logs.putResourcePolicy)).toBeUndefined();
  expect(errorMetadata(error)).toEqual({
    provider: "AWS",
    service: "cloudwatch-logs",
    call: "PutRetentionPolicy",
    command: "PutRetentionPolicyCommand",
    code: "OperationAbortedException",
    status: 400,
  });
});

test("the same error is tagged with each call's own entry", async () => {
  const logs = stubbed(async () => {
    throw sdkError("OperationAbortedException", 400, BUSY);
  });
  const error = await logs
    .putResourcePolicy({ resourceArn: "arn" })
    .catch((e: unknown) => e);
  expect(matchError(error, logs.putResourcePolicy)?.kind).toBe("refused");
});

test("an error that isn't the SDK's is tagged with the call's details and no code or status", async () => {
  const thrown = Object.freeze(new Error("Could not load credentials"));
  const logs = stubbed(async () => {
    throw thrown;
  });
  const error = await logs
    .deleteLogGroup({ logGroupName: "g" })
    .catch((e: unknown) => e);
  expect(error).toBe(thrown);
  expect(matchError(error, logs.deleteLogGroup)).toBeUndefined();
  expect(errorMetadata(error)).toEqual({
    provider: "AWS",
    service: "cloudwatch-logs",
    call: "DeleteLogGroup",
    command: "DeleteLogGroupCommand",
  });
});
