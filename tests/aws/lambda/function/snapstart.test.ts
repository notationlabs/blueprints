import { beforeAll, expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/lambda/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  failure,
  functions,
  lambda,
  roles,
  waitReady,
  zip,
} from "../helpers.ts";
import { refusedCreate } from "./helpers-config.ts";

const role = roles();
const createFunction = functions();
let Role: string;

beforeAll(async () => {
  Role = await role("snapstart");
});

test("a function's SnapStart is ApplyOn None and OptimizationStatus Off, and ApplyOn PublishedVersions is refused for nodejs22.x by CreateFunction and UpdateFunctionConfiguration", async () => {
  const created = await createFunction("snapstart-node", Role);
  const FunctionName = created.FunctionName!;
  expect(created.SnapStart).toEqual({
    ApplyOn: "None",
    OptimizationStatus: "Off",
  });

  const SnapStart = { ApplyOn: "PublishedVersions" } as const;
  const entry = {
    kind: "invalid input",
    code: "InvalidParameterValueException",
    status: 400,
    message: "{Runtime} is not supported for SnapStart enabled functions.",
  };
  const refused = await refusedCreate(
    Role,
    { SnapStart },
    createFunction.track,
  );
  expectError(refused, AwsInvalidInputError, entry);
  expect(refused.message).toBe(
    "nodejs22.x is not supported for SnapStart enabled functions.",
  );
  await waitReady(FunctionName);
  expectError(
    await failure(
      lambda.updateFunctionConfiguration({ FunctionName, SnapStart }),
    ),
    AwsInvalidInputError,
    entry,
  );
  expect((await waitReady(FunctionName)).SnapStart).toEqual({
    ApplyOn: "None",
    OptimizationStatus: "Off",
  });
});

// The function is never invoked or published, so its code needn't be a
// Java class.
test("a java21 function accepts ApplyOn PublishedVersions on create, with OptimizationStatus Off for $LATEST, and UpdateFunctionConfiguration sets it back to None", async () => {
  const created = await createFunction("snapstart-java", Role, {
    Runtime: "java21",
    Handler: "example.Handler::handleRequest",
    Code: { ZipFile: zip({ "example/README.txt": "not a class" }) },
    SnapStart: { ApplyOn: "PublishedVersions" },
  });
  const FunctionName = created.FunctionName!;
  expect(created.SnapStart).toEqual({
    ApplyOn: "PublishedVersions",
    OptimizationStatus: "Off",
  });
  expect((await waitReady(FunctionName)).SnapStart).toEqual({
    ApplyOn: "PublishedVersions",
    OptimizationStatus: "Off",
  });
  await lambda.updateFunctionConfiguration({
    FunctionName,
    SnapStart: { ApplyOn: "None" },
  });
  expect((await waitReady(FunctionName)).SnapStart).toEqual({
    ApplyOn: "None",
    OptimizationStatus: "Off",
  });
});
