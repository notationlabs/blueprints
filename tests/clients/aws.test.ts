import { CloudWatchLogs as AwsCloudWatchLogs } from "@aws-sdk/client-cloudwatch-logs";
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
import { expect, expectTypeOf, test, vi } from "vitest";
import { errorMetadata, matchError } from "@notation/blueprints-core";
import { CloudWatchLogs } from "../../blueprints/aws/logs.ts";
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
} from "../../blueprints/aws/logs.ts";

// An error as the AWS SDK throws it: its code in `name`, and its status in
// `$metadata`.
function sdkError(name: string, status: number, message: string) {
  return Object.assign(new Error(message), {
    name,
    $fault: "client",
    $metadata: { httpStatusCode: status, requestId: "r" },
  });
}

// A client with only the methods that a test calls, as the SDK's aggregate
// client has them.
const fake = (methods: Record<string, (...args: any[]) => Promise<unknown>>) =>
  new CloudWatchLogs({ client: methods as never });

const BUSY =
  "A conflicting operation is currently in progress against this resource. Please try again.";

test("an AWS SDK client fits the client's options", () => {
  const client = new AwsCloudWatchLogs({ region: "us-east-1" });
  expect(new CloudWatchLogs({ client })).toBeInstanceOf(CloudWatchLogs);
});

// The client's options check each SDK method against the method's input. A
// call whose members are all optional matches the SDK's overload that takes no
// input, which fits any input, so this checks each input against the SDK's.
test("each method's input is an input of the SDK's command", () => {
  expectTypeOf<CreateLogGroupInput>().toExtend<CreateLogGroupCommandInput>();
  expectTypeOf<DescribeLogGroupsInput>().toExtend<DescribeLogGroupsCommandInput>();
  // The blueprint types dataSources and logGroupTags as lists of objects with
  // no members, and the SDK's entries require a name or a key.
  type Untyped = "dataSources" | "logGroupTags";
  expectTypeOf<Omit<ListLogGroupsInput, Untyped>>().toExtend<
    Omit<ListLogGroupsCommandInput, Untyped>
  >();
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

// An SDK client whose deleteLogGroup takes `Input` in place of the SDK's
// input.
type WithDeleteLogGroup<Input> = Omit<AwsCloudWatchLogs, "deleteLogGroup"> & {
  deleteLogGroup: (input: Input) => Promise<unknown>;
};

test("an SDK client whose method doesn't accept the method's input doesn't fit the client's options", () => {
  const client = new AwsCloudWatchLogs({ region: "us-east-1" });
  const renamed = client as unknown as WithDeleteLogGroup<{ name: string }>;
  const stricter = client as unknown as WithDeleteLogGroup<{
    logGroupName: string;
    force: boolean;
  }>;
  // @ts-expect-error deleteLogGroup doesn't take logGroupName.
  new CloudWatchLogs({ client: renamed });
  // @ts-expect-error deleteLogGroup requires a member that the input lacks.
  new CloudWatchLogs({ client: stricter });
});

test("each method sends its input and options with the SDK's method of the same name, and returns its answer", async () => {
  const putRetentionPolicy = vi.fn(async () => ({ $metadata: {} }));
  const logs = fake({ putRetentionPolicy });
  const abortSignal = new AbortController().signal;
  const input = { logGroupName: "g", retentionInDays: 7 } as const;
  expect(await logs.putRetentionPolicy(input, { abortSignal })).toEqual({
    $metadata: {},
  });
  expect(putRetentionPolicy).toHaveBeenCalledWith(input, { abortSignal });
});

test("an error that a call's blueprint lists is tagged with its entry and the call's details, and thrown as it is", async () => {
  const thrown = sdkError("OperationAbortedException", 400, BUSY);
  const logs = fake({
    putRetentionPolicy: async () => {
      throw thrown;
    },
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
    service: "logs",
    call: "PutRetentionPolicy",
    command: "PutRetentionPolicyCommand",
    code: "OperationAbortedException",
    status: 400,
  });
});

test("the same error is tagged with each call's own entry", async () => {
  const logs = fake({
    putResourcePolicy: async () => {
      throw sdkError("OperationAbortedException", 400, BUSY);
    },
  });
  const error = await logs
    .putResourcePolicy({ resourceArn: "arn" })
    .catch((e: unknown) => e);
  expect(matchError(error, logs.putResourcePolicy)?.kind).toBe("refused");
});

test("an error that isn't the SDK's is tagged with the call's details and no code or status", async () => {
  const thrown = Object.freeze(new Error("Could not load credentials"));
  const logs = fake({
    deleteLogGroup: async () => {
      throw thrown;
    },
  });
  const error = await logs
    .deleteLogGroup({ logGroupName: "g" })
    .catch((e: unknown) => e);
  expect(error).toBe(thrown);
  expect(matchError(error, logs.deleteLogGroup)).toBeUndefined();
  expect(errorMetadata(error)).toEqual({
    provider: "AWS",
    service: "logs",
    call: "DeleteLogGroup",
    command: "DeleteLogGroupCommand",
  });
});
