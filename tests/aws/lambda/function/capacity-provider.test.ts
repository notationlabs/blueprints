import { beforeAll, expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsNotFoundError,
} from "../../../../blueprints/aws/lambda/index.ts";
import { expectError } from "../../../helpers.ts";
import { failure, functions, lambda, name, region, roles } from "../helpers.ts";
import { accountId } from "../../iam/role/helpers-core.ts";

// A capacity provider runs EC2 instances for its functions, so the tests make
// none, and send the ARN of one that doesn't exist.

const role = roles();
const createFunction = functions();
let Role: string;
let missing: string;

// The first function waits until Lambda can assume the new role, so that
// the refusals below are for the values and not for the role.
beforeAll(async () => {
  Role = await role("capacity-provider");
  await createFunction("capacity-provider-first", Role);
  missing = `arn:aws:lambda:${region}:${await accountId()}:capacity-provider:bp-missing-provider`;
}, 120_000);

// Asserts that no function of the name was made.
async function noFunction(FunctionName: string) {
  expect(
    (await failure(lambda.getFunction({ FunctionName }))).constructor,
  ).toBe(AwsNotFoundError);
}

test("CreateFunction with a CapacityProviderConfig of a capacity provider that doesn't exist is refused with ResourceNotFoundException 404 'Capacity provider not found: {arn}. ...', and makes no function", async () => {
  const FunctionName = name("capacity-provider-missing");
  const error = await failure(
    createFunction("capacity-provider-missing", Role, {
      FunctionName,
      CapacityProviderConfig: {
        LambdaManagedInstancesCapacityProviderConfig: {
          CapacityProviderArn: missing,
        },
      },
    }),
  );
  expectError(error, AwsNotFoundError, {
    kind: "not found",
    code: "ResourceNotFoundException",
    status: 404,
    message: `Capacity provider not found: ${missing}. Check that the ARN is correct and the capacity provider exists in this Region.`,
  });
  await noFunction(FunctionName);
});

test("an ExecutionEnvironmentMemoryGiBPerVCpu with a fraction, such as 2.5, is refused with InvalidParameterValueException 'The value must be 2, 4, or 8 GiB per vCPU.'", async () => {
  const FunctionName = name("capacity-provider-ratio");
  const error = await failure(
    createFunction("capacity-provider-ratio", Role, {
      FunctionName,
      MemorySize: 8192,
      CapacityProviderConfig: {
        LambdaManagedInstancesCapacityProviderConfig: {
          CapacityProviderArn: missing,
          ExecutionEnvironmentMemoryGiBPerVCpu: 2.5,
        },
      },
    }),
  );
  expectError(error, AwsInvalidInputError, {
    kind: "invalid input",
    code: "InvalidParameterValueException",
    status: 400,
    message:
      "The specified value for ExecutionEnvironmentMemoryGiBPerVCpu isn't valid. The value must be 2, 4, or 8 GiB per vCPU.",
  });
  await noFunction(FunctionName);
});
