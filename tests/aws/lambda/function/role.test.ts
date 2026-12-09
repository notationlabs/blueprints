import { STS } from "@aws-sdk/client-sts";
import { afterAll, expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/lambda/index.ts";
import { expectError } from "../../../helpers.ts";
import { destroyRole, iam, roleName, trustPolicy } from "../../iam/helpers.ts";
import {
  failure,
  functions,
  HANDLER,
  lambda,
  name,
  nodeZip,
  region,
  roles,
  RUNTIME,
} from "../helpers.ts";

const role = roles();
const createFunction = functions();
// Deletes any function that a refused CreateFunction created after all.
const track = createFunction.track;
const roleNames: string[] = [];
afterAll(async () => {
  for (const name of roleNames) await destroyRole(name);
});

const cannotAssume =
  "The role defined for the function cannot be assumed by Lambda.";

// CreateFunction of a new function with `Role`. Returns the error it threw,
// and checks that no function was created.
async function refusedCreate(Role: string) {
  const FunctionName = name("role");
  track(FunctionName);
  const error = await failure(
    lambda.createFunction({
      FunctionName,
      Role,
      Runtime: RUNTIME,
      Handler: HANDLER,
      Code: { ZipFile: nodeZip() },
    }),
  );
  const read = await failure(lambda.getFunction({ FunctionName }));
  expect(read.code).toBe("ResourceNotFoundException");
  return error;
}

test("CreateFunction with a role created just before is refused with InvalidParameterValueException 400 'The role defined for the function cannot be assumed by Lambda.', and no function is created", async () => {
  const Role = await role("role-new");
  const error = await refusedCreate(Role);
  expect(error.code).toBe("InvalidParameterValueException");
  expect(error.status).toBe(400);
  expect(error.message).toBe(cannotAssume);
  // The same call succeeds once IAM's change reaches Lambda, but the answer
  // is the one for a role that Lambda can never assume.
  expectError(error, AwsInvalidInputError, {
    kind: "invalid input",
    code: "InvalidParameterValueException",
    status: 400,
    message: cannotAssume,
  });
});

test("CreateFunction with the ARN of a role that doesn't exist is refused with the same InvalidParameterValueException 400 'The role defined for the function cannot be assumed by Lambda.', and no function is created", async () => {
  const { Account } = await new STS({ region }).getCallerIdentity({});
  const missing = `arn:aws:iam::${Account}:role/${roleName("missing")}`;
  const error = await refusedCreate(missing);
  expectError(error, AwsInvalidInputError, {
    kind: "invalid input",
    code: "InvalidParameterValueException",
    status: 400,
    message: cannotAssume,
  });
});

test("CreateFunction with a role whose trust policy doesn't trust lambda.amazonaws.com is refused with the same InvalidParameterValueException 400 'The role defined for the function cannot be assumed by Lambda.', and no function is created", async () => {
  const RoleName = roleName("role-ec2");
  roleNames.push(RoleName);
  const { Role } = await iam.createRole({
    RoleName,
    AssumeRolePolicyDocument: trustPolicy("ec2.amazonaws.com"),
  });
  // A role that trusts Lambda, created after the other. Once Lambda can
  // assume it, the delay of a new role has passed for the other too, so
  // that the refusal is for the trust policy.
  await createFunction("role-trusted", await role("role-trusted"));
  const error = await refusedCreate(Role!.Arn!);
  expectError(error, AwsInvalidInputError, {
    kind: "invalid input",
    code: "InvalidParameterValueException",
    status: 400,
    message: cannotAssume,
  });
});

test("CreateFunction with a malformed role ARN is refused with ValidationException 400 '1 validation error detected: Value '{Role}' at 'role' failed to satisfy constraint: Member must satisfy regular expression pattern: arn:(aws[a-zA-Z-]*)?:iam::\\d{12}:role/?[a-zA-Z_0-9+=,.@\\-_/]+', and no function is created", async () => {
  for (const Role of ["not-an-arn", "arn:aws:iam::123:role/x"]) {
    const error = await refusedCreate(Role);
    expect(error.code).toBe("ValidationException");
    expect(error.status).toBe(400);
    expect(error.message).toBe(
      `1 validation error detected: Value '${Role}' at 'role' failed to satisfy constraint: Member must satisfy regular expression pattern: arn:(aws[a-zA-Z-]*)?:iam::\\d{12}:role/?[a-zA-Z_0-9+=,.@\\-_/]+`,
    );
    expectError(error, AwsInvalidInputError, {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '{Role}' at 'role' failed to satisfy constraint: {constraint}",
    });
  }
});
