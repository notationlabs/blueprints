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
import type {
  CreateQueueCommandInput as SqsCreateQueueCommandInput,
  GetQueueUrlCommandInput as SqsGetQueueUrlCommandInput,
  GetQueueAttributesCommandInput as SqsGetQueueAttributesCommandInput,
  SetQueueAttributesCommandInput as SqsSetQueueAttributesCommandInput,
  DeleteQueueCommandInput as SqsDeleteQueueCommandInput,
  ListQueuesCommandInput as SqsListQueuesCommandInput,
  TagQueueCommandInput as SqsTagQueueCommandInput,
  UntagQueueCommandInput as SqsUntagQueueCommandInput,
  ListQueueTagsCommandInput as SqsListQueueTagsCommandInput,
} from "@aws-sdk/client-sqs";
import type {
  CreateQueueInput as SqsCreateQueueInput,
  GetQueueUrlInput as SqsGetQueueUrlInput,
  GetQueueAttributesInput as SqsGetQueueAttributesInput,
  SetQueueAttributesInput as SqsSetQueueAttributesInput,
  DeleteQueueInput as SqsDeleteQueueInput,
  ListQueuesInput as SqsListQueuesInput,
  TagQueueInput as SqsTagQueueInput,
  UntagQueueInput as SqsUntagQueueInput,
  ListQueueTagsInput as SqsListQueueTagsInput,
} from "../../blueprints/aws/sqs/index.ts";
import { afterEach, expect, expectTypeOf, test, vi } from "vitest";
import { errorMetadata, matchError } from "@notation/blueprints-core";
import {
  AwsAlreadyExistsError,
  AwsCancelledError,
  AwsError,
  AwsInvalidInputError,
  AwsNetworkError,
  AwsNotFoundError,
  AwsPermissionError,
  AwsPreconditionError,
  AwsQuotaExceededError,
  AwsUnavailableError,
  CloudWatchLogs,
} from "../../blueprints/aws/cloudwatch-logs/index.ts";
import {
  AwsClient,
  serviceMethod,
} from "../../blueprints/aws/cloudwatch-logs/client.ts";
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
import type {
  AttachRolePolicyCommandInput as IamAttachRolePolicyCommandInput,
  DetachRolePolicyCommandInput as IamDetachRolePolicyCommandInput,
  ListAttachedRolePoliciesCommandInput as IamListAttachedRolePoliciesCommandInput,
  PutRolePolicyCommandInput as IamPutRolePolicyCommandInput,
  GetRolePolicyCommandInput as IamGetRolePolicyCommandInput,
  DeleteRolePolicyCommandInput as IamDeleteRolePolicyCommandInput,
  ListRolePoliciesCommandInput as IamListRolePoliciesCommandInput,
  CreateRoleCommandInput as IamCreateRoleCommandInput,
  GetRoleCommandInput as IamGetRoleCommandInput,
  ListRolesCommandInput as IamListRolesCommandInput,
  UpdateRoleCommandInput as IamUpdateRoleCommandInput,
  UpdateRoleDescriptionCommandInput as IamUpdateRoleDescriptionCommandInput,
  UpdateAssumeRolePolicyCommandInput as IamUpdateAssumeRolePolicyCommandInput,
  PutRolePermissionsBoundaryCommandInput as IamPutRolePermissionsBoundaryCommandInput,
  DeleteRolePermissionsBoundaryCommandInput as IamDeleteRolePermissionsBoundaryCommandInput,
  TagRoleCommandInput as IamTagRoleCommandInput,
  UntagRoleCommandInput as IamUntagRoleCommandInput,
  ListRoleTagsCommandInput as IamListRoleTagsCommandInput,
  DeleteRoleCommandInput as IamDeleteRoleCommandInput,
} from "@aws-sdk/client-iam";
import type {
  AttachRolePolicyInput as IamAttachRolePolicyInput,
  DetachRolePolicyInput as IamDetachRolePolicyInput,
  ListAttachedRolePoliciesInput as IamListAttachedRolePoliciesInput,
  PutRolePolicyInput as IamPutRolePolicyInput,
  GetRolePolicyInput as IamGetRolePolicyInput,
  DeleteRolePolicyInput as IamDeleteRolePolicyInput,
  ListRolePoliciesInput as IamListRolePoliciesInput,
  CreateRoleInput as IamCreateRoleInput,
  GetRoleInput as IamGetRoleInput,
  ListRolesInput as IamListRolesInput,
  UpdateRoleInput as IamUpdateRoleInput,
  UpdateRoleDescriptionInput as IamUpdateRoleDescriptionInput,
  UpdateAssumeRolePolicyInput as IamUpdateAssumeRolePolicyInput,
  PutRolePermissionsBoundaryInput as IamPutRolePermissionsBoundaryInput,
  DeleteRolePermissionsBoundaryInput as IamDeleteRolePermissionsBoundaryInput,
  TagRoleInput as IamTagRoleInput,
  UntagRoleInput as IamUntagRoleInput,
  ListRoleTagsInput as IamListRoleTagsInput,
  DeleteRoleInput as IamDeleteRoleInput,
} from "../../blueprints/aws/iam/index.ts";

import type {
  CreateApiCommandInput as ApiGatewayV2CreateApiCommandInput,
  GetApiCommandInput as ApiGatewayV2GetApiCommandInput,
  UpdateApiCommandInput as ApiGatewayV2UpdateApiCommandInput,
  DeleteApiCommandInput as ApiGatewayV2DeleteApiCommandInput,
  GetApisCommandInput as ApiGatewayV2GetApisCommandInput,
  DeleteCorsConfigurationCommandInput as ApiGatewayV2DeleteCorsConfigurationCommandInput,
  TagResourceCommandInput as ApiGatewayV2TagResourceCommandInput,
  UntagResourceCommandInput as ApiGatewayV2UntagResourceCommandInput,
  GetTagsCommandInput as ApiGatewayV2GetTagsCommandInput,
  CreateAuthorizerCommandInput as ApiGatewayV2CreateAuthorizerCommandInput,
  GetAuthorizerCommandInput as ApiGatewayV2GetAuthorizerCommandInput,
  UpdateAuthorizerCommandInput as ApiGatewayV2UpdateAuthorizerCommandInput,
  DeleteAuthorizerCommandInput as ApiGatewayV2DeleteAuthorizerCommandInput,
  GetAuthorizersCommandInput as ApiGatewayV2GetAuthorizersCommandInput,
  CreateIntegrationCommandInput as ApiGatewayV2CreateIntegrationCommandInput,
  GetIntegrationCommandInput as ApiGatewayV2GetIntegrationCommandInput,
  UpdateIntegrationCommandInput as ApiGatewayV2UpdateIntegrationCommandInput,
  DeleteIntegrationCommandInput as ApiGatewayV2DeleteIntegrationCommandInput,
  GetIntegrationsCommandInput as ApiGatewayV2GetIntegrationsCommandInput,
  CreateRouteCommandInput as ApiGatewayV2CreateRouteCommandInput,
  GetRouteCommandInput as ApiGatewayV2GetRouteCommandInput,
  UpdateRouteCommandInput as ApiGatewayV2UpdateRouteCommandInput,
  DeleteRouteCommandInput as ApiGatewayV2DeleteRouteCommandInput,
  GetRoutesCommandInput as ApiGatewayV2GetRoutesCommandInput,
  DeleteRouteRequestParameterCommandInput as ApiGatewayV2DeleteRouteRequestParameterCommandInput,
  CreateStageCommandInput as ApiGatewayV2CreateStageCommandInput,
  GetStageCommandInput as ApiGatewayV2GetStageCommandInput,
  UpdateStageCommandInput as ApiGatewayV2UpdateStageCommandInput,
  DeleteStageCommandInput as ApiGatewayV2DeleteStageCommandInput,
  GetStagesCommandInput as ApiGatewayV2GetStagesCommandInput,
  DeleteAccessLogSettingsCommandInput as ApiGatewayV2DeleteAccessLogSettingsCommandInput,
  DeleteRouteSettingsCommandInput as ApiGatewayV2DeleteRouteSettingsCommandInput,
} from "@aws-sdk/client-apigatewayv2";
import type {
  CreateApiInput as ApiGatewayV2CreateApiInput,
  GetApiInput as ApiGatewayV2GetApiInput,
  UpdateApiInput as ApiGatewayV2UpdateApiInput,
  DeleteApiInput as ApiGatewayV2DeleteApiInput,
  GetApisInput as ApiGatewayV2GetApisInput,
  DeleteCorsConfigurationInput as ApiGatewayV2DeleteCorsConfigurationInput,
  TagResourceInput as ApiGatewayV2TagResourceInput,
  UntagResourceInput as ApiGatewayV2UntagResourceInput,
  GetTagsInput as ApiGatewayV2GetTagsInput,
  CreateAuthorizerInput as ApiGatewayV2CreateAuthorizerInput,
  GetAuthorizerInput as ApiGatewayV2GetAuthorizerInput,
  UpdateAuthorizerInput as ApiGatewayV2UpdateAuthorizerInput,
  DeleteAuthorizerInput as ApiGatewayV2DeleteAuthorizerInput,
  GetAuthorizersInput as ApiGatewayV2GetAuthorizersInput,
  CreateIntegrationInput as ApiGatewayV2CreateIntegrationInput,
  GetIntegrationInput as ApiGatewayV2GetIntegrationInput,
  UpdateIntegrationInput as ApiGatewayV2UpdateIntegrationInput,
  DeleteIntegrationInput as ApiGatewayV2DeleteIntegrationInput,
  GetIntegrationsInput as ApiGatewayV2GetIntegrationsInput,
  CreateRouteInput as ApiGatewayV2CreateRouteInput,
  GetRouteInput as ApiGatewayV2GetRouteInput,
  UpdateRouteInput as ApiGatewayV2UpdateRouteInput,
  DeleteRouteInput as ApiGatewayV2DeleteRouteInput,
  GetRoutesInput as ApiGatewayV2GetRoutesInput,
  DeleteRouteRequestParameterInput as ApiGatewayV2DeleteRouteRequestParameterInput,
  CreateStageInput as ApiGatewayV2CreateStageInput,
  GetStageInput as ApiGatewayV2GetStageInput,
  UpdateStageInput as ApiGatewayV2UpdateStageInput,
  DeleteStageInput as ApiGatewayV2DeleteStageInput,
  GetStagesInput as ApiGatewayV2GetStagesInput,
  DeleteAccessLogSettingsInput as ApiGatewayV2DeleteAccessLogSettingsInput,
  DeleteRouteSettingsInput as ApiGatewayV2DeleteRouteSettingsInput,
} from "../../blueprints/aws/apigatewayv2/index.ts";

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

// What a method sends for `Input` when it sets the members `K` to undefined
// before the input, as it does for a member whose field has `requiredWhen`
// and that its call's request can leave out.
type Sent<Input, K extends keyof Input> = Omit<Input, K> & {
  [P in K]-?: Input[P] | undefined;
};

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

test("each SQS method's input is an input of the SDK's command", () => {
  expectTypeOf<SqsCreateQueueInput>().toExtend<SqsCreateQueueCommandInput>();
  expectTypeOf<SqsGetQueueUrlInput>().toExtend<SqsGetQueueUrlCommandInput>();
  expectTypeOf<SqsGetQueueAttributesInput>().toExtend<SqsGetQueueAttributesCommandInput>();
  expectTypeOf<SqsSetQueueAttributesInput>().toExtend<SqsSetQueueAttributesCommandInput>();
  expectTypeOf<SqsDeleteQueueInput>().toExtend<SqsDeleteQueueCommandInput>();
  expectTypeOf<SqsListQueuesInput>().toExtend<SqsListQueuesCommandInput>();
  expectTypeOf<SqsTagQueueInput>().toExtend<SqsTagQueueCommandInput>();
  expectTypeOf<SqsUntagQueueInput>().toExtend<SqsUntagQueueCommandInput>();
  expectTypeOf<SqsListQueueTagsInput>().toExtend<SqsListQueueTagsCommandInput>();
});

test("each IAM method's input is an input of the SDK's command", () => {
  expectTypeOf<IamAttachRolePolicyInput>().toExtend<IamAttachRolePolicyCommandInput>();
  expectTypeOf<IamDetachRolePolicyInput>().toExtend<IamDetachRolePolicyCommandInput>();
  expectTypeOf<IamListAttachedRolePoliciesInput>().toExtend<IamListAttachedRolePoliciesCommandInput>();
  expectTypeOf<IamPutRolePolicyInput>().toExtend<IamPutRolePolicyCommandInput>();
  expectTypeOf<IamGetRolePolicyInput>().toExtend<IamGetRolePolicyCommandInput>();
  expectTypeOf<IamDeleteRolePolicyInput>().toExtend<IamDeleteRolePolicyCommandInput>();
  expectTypeOf<IamListRolePoliciesInput>().toExtend<IamListRolePoliciesCommandInput>();
  expectTypeOf<IamCreateRoleInput>().toExtend<IamCreateRoleCommandInput>();
  expectTypeOf<IamGetRoleInput>().toExtend<IamGetRoleCommandInput>();
  expectTypeOf<IamListRolesInput>().toExtend<IamListRolesCommandInput>();
  expectTypeOf<IamUpdateRoleInput>().toExtend<IamUpdateRoleCommandInput>();
  expectTypeOf<IamUpdateRoleDescriptionInput>().toExtend<IamUpdateRoleDescriptionCommandInput>();
  expectTypeOf<IamUpdateAssumeRolePolicyInput>().toExtend<IamUpdateAssumeRolePolicyCommandInput>();
  expectTypeOf<IamPutRolePermissionsBoundaryInput>().toExtend<IamPutRolePermissionsBoundaryCommandInput>();
  expectTypeOf<IamDeleteRolePermissionsBoundaryInput>().toExtend<IamDeleteRolePermissionsBoundaryCommandInput>();
  expectTypeOf<IamTagRoleInput>().toExtend<IamTagRoleCommandInput>();
  expectTypeOf<IamUntagRoleInput>().toExtend<IamUntagRoleCommandInput>();
  expectTypeOf<IamListRoleTagsInput>().toExtend<IamListRoleTagsCommandInput>();
  expectTypeOf<IamDeleteRoleInput>().toExtend<IamDeleteRoleCommandInput>();
});

test("each API Gateway V2 method's input is an input of the SDK's command", () => {
  expectTypeOf<ApiGatewayV2CreateApiInput>().toExtend<ApiGatewayV2CreateApiCommandInput>();
  expectTypeOf<ApiGatewayV2GetApiInput>().toExtend<ApiGatewayV2GetApiCommandInput>();
  expectTypeOf<ApiGatewayV2UpdateApiInput>().toExtend<ApiGatewayV2UpdateApiCommandInput>();
  expectTypeOf<ApiGatewayV2DeleteApiInput>().toExtend<ApiGatewayV2DeleteApiCommandInput>();
  expectTypeOf<ApiGatewayV2GetApisInput>().toExtend<ApiGatewayV2GetApisCommandInput>();
  expectTypeOf<ApiGatewayV2DeleteCorsConfigurationInput>().toExtend<ApiGatewayV2DeleteCorsConfigurationCommandInput>();
  expectTypeOf<ApiGatewayV2TagResourceInput>().toExtend<ApiGatewayV2TagResourceCommandInput>();
  expectTypeOf<ApiGatewayV2UntagResourceInput>().toExtend<ApiGatewayV2UntagResourceCommandInput>();
  expectTypeOf<ApiGatewayV2GetTagsInput>().toExtend<ApiGatewayV2GetTagsCommandInput>();
  // The SDK's type requires IdentitySource, which API Gateway requires only
  // of a JWT authorizer. The client sends it as undefined before the input,
  // so the SDK's command gets the input with IdentitySource made required.
  expectTypeOf<ApiGatewayV2CreateAuthorizerInput>().not.toExtend<ApiGatewayV2CreateAuthorizerCommandInput>();
  expectTypeOf<
    Sent<ApiGatewayV2CreateAuthorizerInput, "IdentitySource">
  >().toExtend<ApiGatewayV2CreateAuthorizerCommandInput>();
  expectTypeOf<ApiGatewayV2GetAuthorizerInput>().toExtend<ApiGatewayV2GetAuthorizerCommandInput>();
  expectTypeOf<ApiGatewayV2UpdateAuthorizerInput>().toExtend<ApiGatewayV2UpdateAuthorizerCommandInput>();
  expectTypeOf<ApiGatewayV2DeleteAuthorizerInput>().toExtend<ApiGatewayV2DeleteAuthorizerCommandInput>();
  expectTypeOf<ApiGatewayV2GetAuthorizersInput>().toExtend<ApiGatewayV2GetAuthorizersCommandInput>();
  expectTypeOf<ApiGatewayV2CreateIntegrationInput>().toExtend<ApiGatewayV2CreateIntegrationCommandInput>();
  expectTypeOf<ApiGatewayV2GetIntegrationInput>().toExtend<ApiGatewayV2GetIntegrationCommandInput>();
  expectTypeOf<ApiGatewayV2UpdateIntegrationInput>().toExtend<ApiGatewayV2UpdateIntegrationCommandInput>();
  expectTypeOf<ApiGatewayV2DeleteIntegrationInput>().toExtend<ApiGatewayV2DeleteIntegrationCommandInput>();
  expectTypeOf<ApiGatewayV2GetIntegrationsInput>().toExtend<ApiGatewayV2GetIntegrationsCommandInput>();
  expectTypeOf<ApiGatewayV2CreateRouteInput>().toExtend<ApiGatewayV2CreateRouteCommandInput>();
  expectTypeOf<ApiGatewayV2GetRouteInput>().toExtend<ApiGatewayV2GetRouteCommandInput>();
  expectTypeOf<ApiGatewayV2UpdateRouteInput>().toExtend<ApiGatewayV2UpdateRouteCommandInput>();
  expectTypeOf<ApiGatewayV2DeleteRouteInput>().toExtend<ApiGatewayV2DeleteRouteCommandInput>();
  expectTypeOf<ApiGatewayV2GetRoutesInput>().toExtend<ApiGatewayV2GetRoutesCommandInput>();
  expectTypeOf<ApiGatewayV2DeleteRouteRequestParameterInput>().toExtend<ApiGatewayV2DeleteRouteRequestParameterCommandInput>();
  expectTypeOf<ApiGatewayV2CreateStageInput>().toExtend<ApiGatewayV2CreateStageCommandInput>();
  expectTypeOf<ApiGatewayV2GetStageInput>().toExtend<ApiGatewayV2GetStageCommandInput>();
  expectTypeOf<ApiGatewayV2UpdateStageInput>().toExtend<ApiGatewayV2UpdateStageCommandInput>();
  expectTypeOf<ApiGatewayV2DeleteStageInput>().toExtend<ApiGatewayV2DeleteStageCommandInput>();
  expectTypeOf<ApiGatewayV2GetStagesInput>().toExtend<ApiGatewayV2GetStagesCommandInput>();
  expectTypeOf<ApiGatewayV2DeleteAccessLogSettingsInput>().toExtend<ApiGatewayV2DeleteAccessLogSettingsCommandInput>();
  expectTypeOf<ApiGatewayV2DeleteRouteSettingsInput>().toExtend<ApiGatewayV2DeleteRouteSettingsCommandInput>();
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

test("a client's requestTimeout is passed to each call that doesn't set its own", async () => {
  send.mockImplementation((async () => ({ $metadata: {} })) as never);
  const logs = new CloudWatchLogs({ region: "us-east-1", requestTimeout: 500 });
  const abortSignal = new AbortController().signal;
  await logs.deleteLogGroup({ logGroupName: "g" });
  await logs.deleteLogGroup({ logGroupName: "g" }, { abortSignal });
  await logs.deleteLogGroup({ logGroupName: "g" }, { requestTimeout: 10 });
  expect(send.mock.calls.map(([, options]) => options)).toEqual([
    { requestTimeout: 500 },
    { abortSignal, requestTimeout: 500 },
    { requestTimeout: 10 },
  ]);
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

test("a client gives the SDK client only its region, profile, credentials and endpoint", async () => {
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

test("an error that AWS answers with is thrown as an AwsError of its kind's class, with its entry, the call's details, and the SDK's error as its cause", async () => {
  const thrown = sdkError("OperationAbortedException", 400, BUSY);
  const logs = stubbed(async () => {
    throw thrown;
  });
  const error = await logs
    .putRetentionPolicy({ logGroupName: "g", retentionInDays: 7 })
    .catch((e: unknown) => e);

  expect(error).toBeInstanceOf(AwsUnavailableError);
  expect(error).toBeInstanceOf(AwsError);
  const aws = error as AwsError;
  expect(aws.name).toBe("AwsUnavailableError");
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
  expect(matchError(error)).toEqual(entry);
  expect(matchError(error, logs.putRetentionPolicy)).toEqual(entry);
  expect(matchError(error, logs.putResourcePolicy)).toBeUndefined();
  expect(
    matchError(error, [logs.putResourcePolicy, logs.putRetentionPolicy]),
  ).toEqual(entry);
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

test("the same answer matches each call's own entry, and throws the class of its kind", async () => {
  const logs = stubbed(async () => {
    throw sdkError("OperationAbortedException", 400, BUSY);
  });
  const error = await logs
    .putResourcePolicy({ resourceArn: "arn" })
    .catch((e: unknown) => e);
  expect(matchError(error, logs.putResourcePolicy)?.kind).toBe("refused");
  expect(error).toBeInstanceOf(AwsPreconditionError);
});

// An answer that matches an entry of each kind, and the method whose call
// lists the entry.
const kinds = [
  {
    kind: "not found",
    Class: AwsNotFoundError,
    method: "deleteLogGroup",
    code: "ResourceNotFoundException",
    message: "The specified log group does not exist.",
  },
  {
    kind: "already exists",
    Class: AwsAlreadyExistsError,
    method: "createLogGroup",
    code: "ResourceAlreadyExistsException",
    message: "The specified log group already exists",
  },
  {
    kind: "refused",
    Class: AwsPreconditionError,
    method: "deleteLogGroup",
    code: "InvalidParameterException",
    message:
      "LogGroup has delete protection enabled. Disable delete protection before attempting to delete the resource.",
  },
  {
    kind: "retry",
    Class: AwsUnavailableError,
    method: "deleteLogGroup",
    code: "ServiceUnavailableException",
    message: "Unavailable",
  },
  {
    kind: "quota",
    Class: AwsQuotaExceededError,
    method: "createLogGroup",
    code: "LimitExceededException",
    message: "Resource limit exceeded.",
  },
  {
    kind: "invalid input",
    Class: AwsInvalidInputError,
    method: "deleteLogGroup",
    code: "InvalidParameterException",
    message: "Something else",
  },
  {
    kind: "permission",
    Class: AwsPermissionError,
    method: "deleteLogGroup",
    code: "UnrecognizedClientException",
    message: "The security token included in the request is invalid.",
  },
] as const;

test.for(kinds)(
  "an answer that matches an entry of kind $kind throws its class",
  async ({ kind, Class, method, code, message }) => {
    const logs = stubbed(async () => {
      throw sdkError(code, 400, message);
    });
    const error = await logs[method]({ logGroupName: "g" }).catch(
      (e: unknown) => e,
    );
    expect(error).toBeInstanceOf(Class);
    expect((error as Error).name).toBe(Class.name);
    expect(matchError(error, logs[method])?.kind).toBe(kind);
    for (const other of kinds) {
      if (other.Class !== Class) expect(error).not.toBeInstanceOf(other.Class);
    }
    expect(error).not.toBeInstanceOf(AwsNetworkError);
  },
);

// A client of a service whose SDK client rejects every command with `error`.
class Fake extends AwsClient {
  readonly call = serviceMethod("fake")(
    this,
    "Call",
    [{ kind: "unknown", code: "Odd" }],
    (input: {}) => input,
  );

  constructor(error: unknown) {
    super({
      send: async () => {
        throw error;
      },
    });
  }
}

test("an answer that matches an entry of kind unknown, or none, throws an AwsError itself", async () => {
  for (const code of ["Odd", "Other"]) {
    const fake = new Fake(sdkError(code, 500, "x"));
    const error = await fake.call({}).catch((e: unknown) => e);
    expect(Object.getPrototypeOf(error)).toBe(AwsError.prototype);
    expect((error as AwsError).name).toBe("AwsError");
    expect(errorMetadata(error)).toEqual({
      provider: "AWS",
      service: "fake",
      call: "Call",
      command: "CallCommand",
      code,
      status: 500,
    });
  }
  const fake = new Fake(sdkError("Odd", 500, "x"));
  const error = await fake.call({}).catch((e: unknown) => e);
  expect(matchError(error, fake.call)).toEqual({
    kind: "unknown",
    code: "Odd",
  });
  const other = await new Fake(sdkError("Other", 500, "x"))
    .call({})
    .catch((e: unknown) => e);
  expect(matchError(other, fake.call)).toBeUndefined();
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
  expect(error).toBeInstanceOf(AwsNotFoundError);
  expect((error as AwsError).cause).toBeInstanceOf(ResourceNotFoundException);
  expect((error as AwsError).code).toBe("ResourceNotFoundException");
  expect(matchError(error, logs.deleteLogGroup)?.kind).toBe("not found");
});

test("calls that the SDK rejects with the same answer each throw their own error, which matchError reads as its own call's", async () => {
  const thrown = sdkError("OperationAbortedException", 400, BUSY);
  const logs = stubbed(async () => {
    throw thrown;
  });
  const [retention, policy] = await Promise.all([
    logs
      .putRetentionPolicy({ logGroupName: "g", retentionInDays: 7 })
      .catch((e: unknown) => e),
    logs.putResourcePolicy({ resourceArn: "arn" }).catch((e: unknown) => e),
  ]);
  expect(retention).not.toBe(policy);
  expect(matchError(retention, logs.putRetentionPolicy)?.kind).toBe("retry");
  expect(matchError(retention, logs.putResourcePolicy)).toBeUndefined();
  expect(matchError(policy, logs.putResourcePolicy)?.kind).toBe("refused");
  expect(matchError(policy, logs.putRetentionPolicy)).toBeUndefined();
});

test("matchError narrows to the errors of the client's methods", () => {
  const logs = new CloudWatchLogs({ region: "us-east-1" });
  const known = (error: unknown) => matchError(error, logs.deleteLogGroup);
  expectTypeOf<NonNullable<ReturnType<typeof known>>["kind"]>().toEqualTypeOf<
    "refused" | "invalid input" | "not found" | "permission" | "retry"
  >();
});

test("an error without an answer from AWS is thrown as an AwsNetworkError, with the call's details and no code or status", async () => {
  const thrown = Object.freeze(new Error("socket hang up"));
  const logs = stubbed(async () => {
    throw thrown;
  });
  const error = await logs
    .deleteLogGroup({ logGroupName: "g" })
    .catch((e: unknown) => e);
  expect(error).toBeInstanceOf(AwsNetworkError);
  expect((error as AwsNetworkError).message).toBe(
    "DeleteLogGroup failed before AWS answered: socket hang up",
  );
  expect((error as AwsNetworkError).cause).toBe(thrown);
  expect((error as AwsNetworkError).status).toBeUndefined();
  expect((error as AwsNetworkError).code).toBeUndefined();
  expect(error).toBeInstanceOf(AwsError);
  expect(errorMetadata(error)).toEqual({
    provider: "AWS",
    service: "cloudwatch-logs",
    call: "DeleteLogGroup",
    command: "DeleteLogGroupCommand",
  });
});

test("calls that the SDK rejects with the same error each throw their own, with their own call", async () => {
  const shared = Object.freeze(new Error("socket hang up"));
  const logs = stubbed(async () => {
    throw shared;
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

test("a call throws the error of the client's credentials function as it is", async () => {
  // A credentials function that shares one attempt between calls, so that
  // both calls reject with its error.
  let pending: Promise<never> | undefined;
  const shared = new Error("No credentials for this tenant");
  const logs = new CloudWatchLogs({
    region: "us-east-1",
    endpoint: "http://127.0.0.1:1",
    credentials: () => (pending ??= Promise.reject(shared)),
  });
  const [created, deleted] = await Promise.all([
    logs.createLogGroup({ logGroupName: "g" }).catch((e: unknown) => e),
    logs.deleteLogGroup({ logGroupName: "g" }).catch((e: unknown) => e),
  ]);
  expect(created).toBe(shared);
  expect(deleted).toBe(shared);
  expect(errorMetadata(shared)).toBeUndefined();
  expect(matchError(shared)).toBeUndefined();
});

test("a call throws the SDK's error as it is when the SDK finds no credentials", async () => {
  const thrown = Object.assign(
    new Error("Could not load credentials from any providers"),
    { name: "CredentialsProviderError" },
  );
  const logs = stubbed(async () => {
    throw thrown;
  });
  const error = await logs
    .deleteLogGroup({ logGroupName: "g" })
    .catch((e: unknown) => e);
  expect(error).toBe(thrown);
  expect(errorMetadata(error)).toBeUndefined();
});

test("a call that its signal stops throws its own AwsCancelledError, with the SDK's AbortError as its cause", async () => {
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
  const calls = ["DeleteLogGroup", "CreateLogGroup"];
  errors.forEach((error, i) => {
    expect(error).toBeInstanceOf(AwsCancelledError);
    expect(error).toBeInstanceOf(AwsError);
    expect((error as Error).name).toBe("AwsCancelledError");
    const abort = (error as Error).cause as Error;
    expect(abort.name).toBe("AbortError");
    expect(abort.cause).toBe(reason);
    expect(errorMetadata(error)).toEqual({
      provider: "AWS",
      service: "cloudwatch-logs",
      call: calls[i],
      command: `${calls[i]}Command`,
    });
  });
  expect(errors[0]).not.toBe(errors[1]);
  expect(Object.keys(reason)).toEqual([]);
});
