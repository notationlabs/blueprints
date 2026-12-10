import { beforeAll, expect, test } from "vitest";
import {
  AwsInvalidInputError,
  type CreateIntegrationInput,
} from "../../../../blueprints/aws/apigatewayv2/index.ts";
import { expectError } from "../../../helpers.ts";
import { apis, failure } from "../helpers.ts";
import { apigw, missingRole, retrying } from "./helpers.ts";

// An AWS service integration names a queue and a role, which API Gateway
// doesn't check when it creates the integration. Neither exists, and nothing
// calls the integration.

const create = apis();
let ApiId: string;
let role: string;

beforeAll(async () => {
  ApiId = (await retrying(() => create("integ-aws"))).ApiId!;
  role = await missingRole();
});

const sqs = (input: Partial<CreateIntegrationInput> = {}) =>
  apigw.createIntegration({
    ApiId,
    IntegrationType: "AWS_PROXY",
    IntegrationSubtype: "SQS-SendMessage",
    PayloadFormatVersion: "1.0",
    CredentialsArn: role,
    RequestParameters: {
      QueueUrl: "https://sqs.eu-north-1.amazonaws.com/111111111111/bp-none",
      MessageBody: "$request.body",
    },
    ...input,
  } as CreateIntegrationInput);

const invalid = (message: string) => ({
  kind: "invalid input",
  code: "BadRequestException",
  status: 400,
  message,
});

test("an HTTP API's AWS_PROXY integration with IntegrationSubtype SQS-SendMessage, a role and the parameters QueueUrl and MessageBody is kept without IntegrationUri or IntegrationMethod", async () => {
  const created = await sqs();
  expect(created.IntegrationSubtype).toBe("SQS-SendMessage");
  expect(created.CredentialsArn).toBe(role);
  expect(created.IntegrationUri).toBeUndefined();
  expect(created.IntegrationMethod).toBeUndefined();
  expect(created.RequestParameters).toEqual({
    QueueUrl: "https://sqs.eu-north-1.amazonaws.com/111111111111/bp-none",
    MessageBody: "$request.body",
  });
});

// The required parameters of each subtype, as the subtype reference gives
// them, with made-up values.
const QUEUE = "https://sqs.eu-north-1.amazonaws.com/111111111111/bp-none";
const MACHINE = "arn:aws:states:eu-north-1:111111111111:stateMachine:bp-none";
const subtypes: Record<string, Record<string, string>> = {
  "EventBridge-PutEvents": {
    Detail: "$request.body",
    DetailType: "t",
    Source: "s",
  },
  "SQS-SendMessage": { QueueUrl: QUEUE, MessageBody: "$request.body" },
  "SQS-ReceiveMessage": { QueueUrl: QUEUE },
  "SQS-DeleteMessage": { QueueUrl: QUEUE, ReceiptHandle: "$request.body.h" },
  "SQS-PurgeQueue": { QueueUrl: QUEUE },
  "AppConfig-GetConfiguration": {
    Application: "a",
    Environment: "e",
    Configuration: "c",
    ClientId: "id",
  },
  "Kinesis-PutRecord": {
    StreamName: "s",
    Data: "$request.body",
    PartitionKey: "k",
  },
  "StepFunctions-StartExecution": { StateMachineArn: MACHINE },
  "StepFunctions-StartSyncExecution": { StateMachineArn: MACHINE },
  "StepFunctions-StopExecution": {
    ExecutionArn: "arn:aws:states:eu-north-1:111111111111:execution:bp:none",
  },
};

test("each subtype of the subtype reference is accepted with its required parameters, whose resources don't exist, and kept as sent", async () => {
  for (const [IntegrationSubtype, RequestParameters] of Object.entries(
    subtypes,
  )) {
    const created = await sqs({
      IntegrationSubtype: IntegrationSubtype as never,
      RequestParameters,
    });
    expect(created.IntegrationSubtype).toBe(IntegrationSubtype);
    expect(created.RequestParameters).toEqual(RequestParameters);
  }
});

test("an IntegrationSubtype integration is refused without its required parameters, without a role, with an IntegrationUri, with PayloadFormatVersion 2.0, with an unknown subtype or one in other letter case, and on an HTTP_PROXY integration", async () => {
  expectError(
    await failure(sqs({ RequestParameters: undefined })),
    AwsInvalidInputError,
    invalid(
      "Operation: SQS-SendMessage requires enabling passthrough, or defining all of the following parameters in the parameter mapping: [QueueUrl, MessageBody]",
    ),
  );
  expectError(
    await failure(sqs({ CredentialsArn: undefined })),
    AwsInvalidInputError,
    invalid(
      "Role ARN must be specified for AWS integration configuration with Subtype: SQS-SendMessage",
    ),
  );
  expectError(
    await failure(
      sqs({
        IntegrationUri: "arn:aws:lambda:eu-north-1:111111111111:function:x",
      }),
    ),
    AwsInvalidInputError,
    invalid(
      "URI should not be specified for AWS_PROXY Integrations with a defined Subtype.",
    ),
  );
  expectError(
    await failure(sqs({ PayloadFormatVersion: "2.0" })),
    AwsInvalidInputError,
    invalid("Operation: SQS-SendMessage is not supported."),
  );
  expectError(
    await failure(sqs({ IntegrationSubtype: "Foo-Bar" as never })),
    AwsInvalidInputError,
    invalid("Operation: Foo-Bar is not supported."),
  );
  expectError(
    await failure(sqs({ IntegrationSubtype: "sqs-sendmessage" as never })),
    AwsInvalidInputError,
    invalid("Operation: sqs-sendmessage is not supported."),
  );
  expectError(
    await failure(
      sqs({
        IntegrationType: "HTTP_PROXY",
        IntegrationUri: "https://example.com",
        IntegrationMethod: "GET",
      }),
    ),
    AwsInvalidInputError,
    invalid("Subtype can only be specified with AWS_PROXY Integrations."),
  );
});
