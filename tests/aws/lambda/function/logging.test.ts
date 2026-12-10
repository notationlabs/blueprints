import { beforeAll, expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/lambda/index.ts";
import { expectError } from "../../../helpers.ts";
import { failure, functions, lambda, roles, waitReady } from "../helpers.ts";
import { refusedCreate } from "./helpers-config.ts";

const role = roles();
const createFunction = functions();
let Role: string;

beforeAll(async () => {
  Role = await role("logging");
  await createFunction("logging-first", Role);
}, 120_000);

const update = async (FunctionName: string, LoggingConfig: object) => {
  await waitReady(FunctionName);
  await lambda.updateFunctionConfiguration({
    FunctionName,
    LoggingConfig,
  } as never);
  return (await waitReady(FunctionName)).LoggingConfig;
};

const textLevel = {
  kind: "invalid input",
  code: "InvalidParameterValueException",
  status: 400,
  message:
    'LogLevel is not supported when LogFormat is set to "Text". Remove LogLevel from your request or change the LogFormat to "JSON" and try again.',
};

test("a function's LoggingConfig is Text with the log group /aws/lambda/<name>, JSON gets the levels INFO when they aren't given, and Text again drops the levels", async () => {
  const created = await createFunction("logging-default", Role);
  const FunctionName = created.FunctionName!;
  expect(created.LoggingConfig).toEqual({
    LogFormat: "Text",
    LogGroup: `/aws/lambda/${FunctionName}`,
  });
  expect(await update(FunctionName, { LogFormat: "JSON" })).toEqual({
    LogFormat: "JSON",
    ApplicationLogLevel: "INFO",
    SystemLogLevel: "INFO",
    LogGroup: `/aws/lambda/${FunctionName}`,
  });
  expect(await update(FunctionName, { LogFormat: "Text" })).toEqual({
    LogFormat: "Text",
    LogGroup: `/aws/lambda/${FunctionName}`,
  });
});

test("CreateFunction with a LoggingConfig without LogFormat makes the function Text", async () => {
  const LogGroup = "/bp/lambda-text-log-group";
  const created = await createFunction("logging-no-format", Role, {
    LoggingConfig: { LogGroup },
  });
  const FunctionName = created.FunctionName!;
  expect(created.LoggingConfig).toEqual({ LogFormat: "Text", LogGroup });
  expect((await waitReady(FunctionName)).LoggingConfig).toEqual({
    LogFormat: "Text",
    LogGroup,
  });
});

test("CreateFunction with LogFormat JSON, levels and a LogGroup reads them back, and UpdateFunctionConfiguration replaces the whole LoggingConfig, so a member that it leaves out returns to its default", async () => {
  const LogGroup = "/bp/lambda-json-log-group";
  const created = await createFunction("logging-json", Role, {
    LoggingConfig: {
      LogFormat: "JSON",
      ApplicationLogLevel: "DEBUG",
      SystemLogLevel: "WARN",
      LogGroup,
    },
  });
  const FunctionName = created.FunctionName!;
  const levels = {
    LogFormat: "JSON",
    ApplicationLogLevel: "DEBUG",
    SystemLogLevel: "WARN",
    LogGroup,
  };
  expect(created.LoggingConfig).toEqual(levels);
  expect(await update(FunctionName, { LogFormat: "JSON" })).toEqual({
    LogFormat: "JSON",
    ApplicationLogLevel: "INFO",
    SystemLogLevel: "INFO",
    LogGroup: `/aws/lambda/${FunctionName}`,
  });
  // Without LogFormat, the update is for Text.
  expect(await update(FunctionName, { LogGroup })).toEqual({
    LogFormat: "Text",
    LogGroup,
  });
  await update(FunctionName, levels);
  expectError(
    await failure(
      lambda.updateFunctionConfiguration({
        FunctionName,
        LoggingConfig: { ApplicationLogLevel: "ERROR" },
      }),
    ),
    AwsInvalidInputError,
    textLevel,
  );
  expect((await waitReady(FunctionName)).LoggingConfig).toEqual(levels);
});

test("a log level with LogFormat Text is refused by CreateFunction and UpdateFunctionConfiguration", async () => {
  for (const LoggingConfig of [
    { LogFormat: "Text", ApplicationLogLevel: "DEBUG" },
    { LogFormat: "Text", SystemLogLevel: "WARN" },
  ]) {
    expectError(
      await refusedCreate(Role, { LoggingConfig }, createFunction.track),
      AwsInvalidInputError,
      textLevel,
    );
  }
  const FunctionName = (await createFunction("logging-text", Role))
    .FunctionName!;
  await waitReady(FunctionName);
  expectError(
    await failure(
      lambda.updateFunctionConfiguration({
        FunctionName,
        LoggingConfig: { ApplicationLogLevel: "DEBUG" },
      }),
    ),
    AwsInvalidInputError,
    textLevel,
  );
});
