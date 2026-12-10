import { beforeAll, expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/lambda/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  failure,
  functions,
  lambda,
  nodeZip,
  roles,
  waitReady,
} from "../helpers.ts";
import { refusedCreate } from "./helpers-config.ts";

const role = roles();
const createFunction = functions();
let Role: string;

beforeAll(async () => {
  Role = await role("architectures");
});

test("CreateFunction makes an arm64 function, UpdateFunctionCode with the code changes it to x86_64, and UpdateFunctionCode with Architectures and no code is refused", async () => {
  const created = await createFunction("architectures", Role, {
    Architectures: ["arm64"],
  });
  const FunctionName = created.FunctionName!;
  expect(created.Architectures).toEqual(["arm64"]);
  await waitReady(FunctionName);

  expectError(
    await failure(
      lambda.updateFunctionCode({ FunctionName, Architectures: ["x86_64"] }),
    ),
    AwsInvalidInputError,
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message: "Please provide a source for function code.",
    },
  );
  expect((await waitReady(FunctionName)).Architectures).toEqual(["arm64"]);

  const updated = await lambda.updateFunctionCode({
    FunctionName,
    ZipFile: nodeZip(),
    Architectures: ["x86_64"],
  });
  expect(updated.Architectures).toEqual(["x86_64"]);
  expect((await waitReady(FunctionName)).Architectures).toEqual(["x86_64"]);

  // The code is the same, so the next update changes only the architecture.
  await lambda.updateFunctionCode({
    FunctionName,
    ZipFile: nodeZip(),
    Architectures: ["arm64"],
  });
  expect((await waitReady(FunctionName)).Architectures).toEqual(["arm64"]);
});

test("CreateFunction with two architectures is refused", async () => {
  // A function created first waits until Lambda can assume the new role, so
  // that the refusal is for the value.
  await createFunction("architectures-first", Role);
  expectError(
    await refusedCreate(
      Role,
      { Architectures: ["x86_64", "arm64"] },
      createFunction.track,
    ),
    AwsInvalidInputError,
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '[x86_64, arm64]' at 'architectures' failed to satisfy constraint: Member must have length less than or equal to 1",
    },
  );
});
