import { expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/lambda/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  failure,
  functions,
  lambda,
  roles,
  withoutMetadata,
} from "../helpers.ts";

const role = roles();
const createFunction = functions();

test("a function's RecursiveLoop is Terminate, PutFunctionRecursionConfig sets Allow and then Terminate, and GetFunctionRecursionConfig reads each at once", async () => {
  const FunctionName = (
    await createFunction("recursion", await role("recursion"))
  ).FunctionName!;
  expect(
    withoutMetadata(await lambda.getFunctionRecursionConfig({ FunctionName })),
  ).toEqual({ RecursiveLoop: "Terminate" });
  for (const RecursiveLoop of ["Allow", "Terminate"] as const) {
    expect(
      withoutMetadata(
        await lambda.putFunctionRecursionConfig({
          FunctionName,
          RecursiveLoop,
        }),
      ),
    ).toEqual({ RecursiveLoop });
    expect(
      withoutMetadata(
        await lambda.getFunctionRecursionConfig({ FunctionName }),
      ),
    ).toEqual({ RecursiveLoop });
  }

  expectError(
    await failure(
      lambda.putFunctionRecursionConfig({
        FunctionName,
        RecursiveLoop: "Never",
      } as never),
    ),
    AwsInvalidInputError,
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value 'Never' at 'recursiveLoop' failed to satisfy constraint: Member must satisfy enum value set: [Terminate, Allow]",
    },
  );
  expect(
    withoutMetadata(await lambda.getFunctionRecursionConfig({ FunctionName })),
  ).toEqual({ RecursiveLoop: "Terminate" });
});
