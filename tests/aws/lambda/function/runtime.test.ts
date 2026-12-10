import { beforeAll, expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/lambda/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  failure,
  functions,
  lambda,
  region,
  roles,
  waitReady,
} from "../helpers.ts";
import { refusedCreate } from "./helpers-config.ts";

const role = roles();
const createFunction = functions();
let Role: string;
let FunctionName: string;

beforeAll(async () => {
  Role = await role("runtime");
  FunctionName = (await createFunction("runtime", Role)).FunctionName!;
}, 120_000);

test("UpdateFunctionConfiguration changes the runtime from nodejs22.x to python3.13 with a new Handler, and the function gets a new RuntimeVersionArn", async () => {
  const before = await waitReady(FunctionName);
  const updated = await lambda.updateFunctionConfiguration({
    FunctionName,
    Runtime: "python3.13",
    Handler: "app.handler",
  });
  expect(updated.Runtime).toBe("python3.13");
  expect(updated.Handler).toBe("app.handler");
  const read = await waitReady(FunctionName);
  expect(read.Runtime).toBe("python3.13");
  expect(read.Handler).toBe("app.handler");
  expect(read.CodeSha256).toBe(before.CodeSha256);
  expect(read.RuntimeVersionConfig!.RuntimeVersionArn).toMatch(
    new RegExp(`^arn:aws:lambda:${region}::runtime:[0-9a-f]{64}$`),
  );
  expect(read.RuntimeVersionConfig!.RuntimeVersionArn).not.toBe(
    before.RuntimeVersionConfig!.RuntimeVersionArn,
  );
});

test("a deprecated runtime such as nodejs12.x or python2.7 is refused by CreateFunction and UpdateFunctionConfiguration", async () => {
  const entry = {
    kind: "invalid input",
    code: "InvalidParameterValueException",
    status: 400,
    message:
      "The runtime parameter of {Runtime} is no longer supported for creating or updating AWS Lambda functions. We recommend you use a supported runtime while creating or updating functions.",
  };
  for (const Runtime of ["nodejs12.x", "python2.7"]) {
    const created = await refusedCreate(
      Role,
      { Runtime },
      createFunction.track,
    );
    expectError(created, AwsInvalidInputError, entry);
    expect(created.message).toContain(`The runtime parameter of ${Runtime} `);
    await waitReady(FunctionName);
    expectError(
      await failure(
        lambda.updateFunctionConfiguration({
          FunctionName,
          Runtime,
        } as never),
      ),
      AwsInvalidInputError,
      entry,
    );
  }
});

test("CreateFunction of a zip function without Runtime is refused naming the runtime, with or without Handler, and one without only Handler is refused naming both", async () => {
  const noRuntime = {
    kind: "invalid input",
    code: "InvalidParameterValueException",
    status: 400,
    message: "Value 'runtime' is required, none supplied",
  };
  expectError(
    await refusedCreate(Role, { Runtime: undefined }, createFunction.track),
    AwsInvalidInputError,
    noRuntime,
  );
  expectError(
    await refusedCreate(
      Role,
      { Runtime: undefined, Handler: undefined },
      createFunction.track,
    ),
    AwsInvalidInputError,
    noRuntime,
  );
  expectError(
    await refusedCreate(Role, { Handler: undefined }, createFunction.track),
    AwsInvalidInputError,
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message:
        "Runtime and Handler are mandatory parameters for functions created with deployment packages.",
    },
  );
});

test("ImageConfig on a Zip function is refused by CreateFunction and UpdateFunctionConfiguration, with different messages", async () => {
  const ImageConfig = { Command: ["app.handler"] };
  expectError(
    await refusedCreate(Role, { ImageConfig }, createFunction.track),
    AwsInvalidInputError,
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message:
        "The ImageConfig parameter is not supported for functions created with deployment packages.",
    },
  );
  await waitReady(FunctionName);
  expectError(
    await failure(
      lambda.updateFunctionConfiguration({ FunctionName, ImageConfig }),
    ),
    AwsInvalidInputError,
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message:
        "Please don't provide ImageConfig when the intended function PackageType is Zip.",
    },
  );
});

test("a Zip function's PackageType can't change: UpdateFunctionCode with an ImageUri is refused", async () => {
  await waitReady(FunctionName);
  const error = await failure(
    lambda.updateFunctionCode({
      FunctionName,
      ImageUri: `123456789012.dkr.ecr.${region}.amazonaws.com/none:latest`,
    }),
  );
  expectError(error, AwsInvalidInputError, {
    kind: "invalid input",
    code: "InvalidParameterValueException",
    status: 400,
    message:
      "Please don't provide ImageUri when updating a function with packageType Zip.",
  });
  expect((await waitReady(FunctionName)).PackageType).toBe("Zip");
});
