import { beforeAll, expect, test } from "vitest";
import {
  AwsInvalidInputError,
  type AddPermissionInput,
} from "../../../../blueprints/aws/lambda/index.ts";
import { failure, lambda } from "../helpers.ts";
import {
  accountId,
  expectEntry,
  resources,
  statements,
  validation,
} from "./helpers.ts";

const { role, createFunction } = resources();

let account: string;
let FunctionName: string;
let FunctionArn: string;

beforeAll(async () => {
  account = await accountId();
  const created = await createFunction("perm-principals");
  FunctionName = created.FunctionName!;
  FunctionArn = created.FunctionArn!;
}, 120_000);

// Adds the statement and returns the statement that AddPermission answered,
// parsed, after checking that GetPolicy has the same statement.
async function add(input: Omit<AddPermissionInput, "FunctionName">) {
  const { Statement } = await lambda.addPermission({ FunctionName, ...input });
  const statement = JSON.parse(Statement);
  expect(
    (await statements(FunctionName)).find((s) => s.Sid === input.StatementId),
  ).toEqual(statement);
  return statement;
}

const invalidPrincipal = {
  kind: "invalid input",
  code: "InvalidParameterValueException",
  status: 400,
  message:
    "The provided principal was invalid. Please check the principal and try again.",
};

test("an account ID as Principal becomes Principal {AWS: arn:aws:iam::<id>:root}", async () => {
  expect(
    await add({
      StatementId: "account",
      Action: "lambda:InvokeFunction",
      Principal: account,
    }),
  ).toEqual({
    Sid: "account",
    Effect: "Allow",
    Principal: { AWS: `arn:aws:iam::${account}:root` },
    Action: "lambda:InvokeFunction",
    Resource: FunctionArn,
  });
});

test("a role's ARN as Principal is kept as Principal {AWS: <role ARN>}", async () => {
  const roleArn = await role();
  expect(
    await add({
      StatementId: "role",
      Action: "lambda:InvokeFunction",
      Principal: roleArn,
    }),
  ).toEqual({
    Sid: "role",
    Effect: "Allow",
    Principal: { AWS: roleArn },
    Action: "lambda:InvokeFunction",
    Resource: FunctionArn,
  });
});

test("the ARN of a role that doesn't exist, a word, and a short number as Principal are InvalidParameterValueException 400 'The provided principal was invalid. ...'", async () => {
  for (const Principal of [
    `arn:aws:iam::${account}:role/bp-perm-no-such-role`,
    "nonsense",
    "123",
  ]) {
    expectEntry(
      await failure(
        lambda.addPermission({
          FunctionName,
          StatementId: "bad-principal",
          Action: "lambda:InvokeFunction",
          Principal,
        }),
      ),
      AwsInvalidInputError,
      invalidPrincipal,
    );
  }
  expect(
    (await statements(FunctionName)).some((s) => s.Sid === "bad-principal"),
  ).toBe(false);
});

test("Principal '*' with FunctionUrlAuthType NONE for lambda:InvokeFunctionUrl is accepted (no PublicPolicyException) as Principal '*' with the condition StringEquals lambda:FunctionUrlAuthType NONE", async () => {
  expect(
    await add({
      StatementId: "public-url",
      Action: "lambda:InvokeFunctionUrl",
      Principal: "*",
      FunctionUrlAuthType: "NONE",
    }),
  ).toEqual({
    Sid: "public-url",
    Effect: "Allow",
    Principal: "*",
    Action: "lambda:InvokeFunctionUrl",
    Resource: FunctionArn,
    Condition: { StringEquals: { "lambda:FunctionUrlAuthType": "NONE" } },
  });
});

test("Principal '*' for lambda:InvokeFunction without any condition is accepted too", async () => {
  expect(
    await add({
      StatementId: "public-invoke",
      Action: "lambda:InvokeFunction",
      Principal: "*",
    }),
  ).toEqual({
    Sid: "public-invoke",
    Effect: "Allow",
    Principal: "*",
    Action: "lambda:InvokeFunction",
    Resource: FunctionArn,
  });
});

test("FunctionUrlAuthType AWS_IAM with an account adds the condition StringEquals lambda:FunctionUrlAuthType AWS_IAM", async () => {
  expect(
    await add({
      StatementId: "url-iam",
      Action: "lambda:InvokeFunctionUrl",
      Principal: account,
      FunctionUrlAuthType: "AWS_IAM",
    }),
  ).toMatchObject({
    Principal: { AWS: `arn:aws:iam::${account}:root` },
    Condition: { StringEquals: { "lambda:FunctionUrlAuthType": "AWS_IAM" } },
  });
});

test("PrincipalOrgID of an organization that the account isn't in is accepted, as the condition StringEquals aws:PrincipalOrgID", async () => {
  expect(
    await add({
      StatementId: "org",
      Action: "lambda:InvokeFunction",
      Principal: "*",
      PrincipalOrgID: "o-abcdefghij",
    }),
  ).toEqual({
    Sid: "org",
    Effect: "Allow",
    Principal: "*",
    Action: "lambda:InvokeFunction",
    Resource: FunctionArn,
    Condition: { StringEquals: { "aws:PrincipalOrgID": "o-abcdefghij" } },
  });
});

test("EventSourceToken becomes the condition StringEquals lambda:EventSourceToken; with Principal alexa-connectedhome.amazonaws.com or alexa-appkit.amazonaws.com it is 'The provided principal was invalid. ...'", async () => {
  expect(
    await add({
      StatementId: "token",
      Action: "lambda:InvokeFunction",
      Principal: account,
      EventSourceToken: "amzn1-ask-skill-abc-123",
    }),
  ).toMatchObject({
    Principal: { AWS: `arn:aws:iam::${account}:root` },
    Condition: {
      StringEquals: { "lambda:EventSourceToken": "amzn1-ask-skill-abc-123" },
    },
  });
  for (const Principal of [
    "alexa-connectedhome.amazonaws.com",
    "alexa-appkit.amazonaws.com",
  ]) {
    expectEntry(
      await failure(
        lambda.addPermission({
          FunctionName,
          StatementId: "alexa",
          Action: "lambda:InvokeFunction",
          Principal,
          EventSourceToken: "amzn1-ask-skill-abc-123",
        }),
      ),
      AwsInvalidInputError,
      invalidPrincipal,
    );
  }
});

test("InvokedViaFunctionUrl true becomes the condition Bool lambda:InvokedViaFunctionUrl 'true'", async () => {
  expect(
    await add({
      StatementId: "via-url",
      Action: "lambda:InvokeFunction",
      Principal: account,
      InvokedViaFunctionUrl: true,
    }),
  ).toEqual({
    Sid: "via-url",
    Effect: "Allow",
    Principal: { AWS: `arn:aws:iam::${account}:root` },
    Action: "lambda:InvokeFunction",
    Resource: FunctionArn,
    Condition: { Bool: { "lambda:InvokedViaFunctionUrl": "true" } },
  });
});

test("Action 'lambda:*', '*', and a lambda: action that doesn't exist or isn't in its usual case are kept as given", async () => {
  for (const [StatementId, Action] of [
    ["all-lambda", "lambda:*"],
    ["all", "*"],
    ["no-such-action", "lambda:NotARealAction"],
    ["lower-case", "lambda:invokefunction"],
  ]) {
    expect(
      await add({ StatementId, Action, Principal: account }),
    ).toMatchObject({ Sid: StatementId, Action });
  }
});

test("an action of another service is ValidationException 400 for the pattern (lambda:[*]|lambda:[a-zA-Z]+|[*])", async () => {
  const error = await failure(
    lambda.addPermission({
      FunctionName,
      StatementId: "s3-action",
      Action: "s3:GetObject",
      Principal: account,
    }),
  );
  expect(error.message).toBe(
    "1 validation error detected: Value 's3:GetObject' at 'action' failed to satisfy constraint: Member must satisfy regular expression pattern: (lambda:[*]|lambda:[a-zA-Z]+|[*])",
  );
  expectEntry(
    error,
    AwsInvalidInputError,
    validation(
      "1 validation error detected: Value '{value}' at 'action' failed to satisfy constraint: Member must satisfy regular expression pattern: (lambda:[*]|lambda:[a-zA-Z]+|[*])",
    ),
  );
});
