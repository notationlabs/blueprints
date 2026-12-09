import { beforeAll, expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsUnavailableError,
} from "../../../../blueprints/aws/lambda/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  failure,
  functions,
  lambda,
  roles,
  waitReady,
  withoutMetadata,
} from "../helpers.ts";

const role = roles();
const createFunction = functions();
let Role: string;

beforeAll(async () => {
  Role = await role("runtime-management");
});

test("a function's runtime updates are Auto, PutRuntimeManagementConfig sets FunctionUpdate, Manual with the function's RuntimeVersionArn and Auto again, each starting an update of the function, and GetRuntimeManagementConfig reads each at once", async () => {
  const created = await createFunction("runtime-management", Role);
  const FunctionName = created.FunctionName!;
  const { FunctionArn } = created;
  const { RuntimeVersionArn } = (await waitReady(FunctionName))
    .RuntimeVersionConfig!;
  const read = async () =>
    withoutMetadata(await lambda.getRuntimeManagementConfig({ FunctionName }));
  expect(await read()).toEqual({ UpdateRuntimeOn: "Auto", FunctionArn });

  for (const [input, answer] of [
    [{ UpdateRuntimeOn: "FunctionUpdate" }, {}],
    [{ UpdateRuntimeOn: "Manual", RuntimeVersionArn }, { RuntimeVersionArn }],
    [{ UpdateRuntimeOn: "Auto" }, {}],
  ] as const) {
    await waitReady(FunctionName);
    expect(
      withoutMetadata(
        await lambda.putRuntimeManagementConfig({ FunctionName, ...input }),
      ),
    ).toEqual({
      UpdateRuntimeOn: input.UpdateRuntimeOn,
      FunctionArn,
      ...answer,
    });
    expect(await read()).toEqual({
      UpdateRuntimeOn: input.UpdateRuntimeOn,
      FunctionArn,
      ...answer,
    });
    // The change is an update of the function, so the next update must wait
    // for it.
    expect(
      (await lambda.getFunctionConfiguration({ FunctionName }))
        .LastUpdateStatus,
    ).toBe("InProgress");
  }
});

test("PutRuntimeManagementConfig with Manual and no RuntimeVersionArn, or Auto with one, is refused", async () => {
  const FunctionName = (
    await createFunction("runtime-management-refused", Role)
  ).FunctionName!;
  const { RuntimeVersionArn } = (await waitReady(FunctionName))
    .RuntimeVersionConfig!;
  expectError(
    await failure(
      lambda.putRuntimeManagementConfig({
        FunctionName,
        UpdateRuntimeOn: "Manual",
      }),
    ),
    AwsInvalidInputError,
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message:
        "Missing runtime version ARN. A runtime version ARN is required when UpdateRuntimeVersionOn=Manual. Provide a valid runtime version ARN and retry the request.",
    },
  );
  expectError(
    await failure(
      lambda.putRuntimeManagementConfig({
        FunctionName,
        UpdateRuntimeOn: "Auto",
        RuntimeVersionArn,
      }),
    ),
    AwsInvalidInputError,
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message:
        "Unexpected runtime version ARN when UpdateRuntimeVersionOn=Auto. Remove the runtime version ARN and retry the request.",
    },
  );
  expect(
    withoutMetadata(await lambda.getRuntimeManagementConfig({ FunctionName }))
      .UpdateRuntimeOn,
  ).toBe("Auto");
});

test("PutRuntimeManagementConfig while an update is InProgress is refused with ResourceConflictException 409 'The operation cannot be performed at this time. An update is in progress for resource: {FunctionArn}', and changes nothing", async () => {
  const created = await createFunction("runtime-management-busy", Role);
  const FunctionName = created.FunctionName!;
  await waitReady(FunctionName);
  const updated = await lambda.updateFunctionConfiguration({
    FunctionName,
    Description: "busy",
  });
  expect(updated.LastUpdateStatus).toBe("InProgress");

  const error = await failure(
    lambda.putRuntimeManagementConfig({
      FunctionName,
      UpdateRuntimeOn: "FunctionUpdate",
    }),
  );
  expectError(error, AwsUnavailableError, {
    kind: "retry",
    code: "ResourceConflictException",
    status: 409,
    message:
      "The operation cannot be performed at this time. An update is in progress for resource: {FunctionArn}",
  });
  expect(error.message).toBe(
    `The operation cannot be performed at this time. An update is in progress for resource: ${created.FunctionArn}`,
  );

  await waitReady(FunctionName);
  expect(
    withoutMetadata(await lambda.getRuntimeManagementConfig({ FunctionName }))
      .UpdateRuntimeOn,
  ).toBe("Auto");
});
