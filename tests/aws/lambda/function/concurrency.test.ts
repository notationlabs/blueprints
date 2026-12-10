import { STS } from "@aws-sdk/client-sts";
import { expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsNotFoundError,
} from "../../../../blueprints/aws/lambda/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  failure,
  functions,
  lambda,
  name,
  region,
  roles,
  sdk,
  waitReady,
  withoutMetadata,
} from "../helpers.ts";

const role = roles();
const createFunction = functions();

// The reservation as GetFunctionConcurrency and GetFunction read it.
async function reads(FunctionName: string) {
  const own = withoutMetadata(
    await lambda.getFunctionConcurrency({ FunctionName }),
  );
  const read = await lambda.getFunction({ FunctionName });
  return {
    own,
    Concurrency: "Concurrency" in read ? read.Concurrency : "omitted",
  };
}

const configuration = async (FunctionName: string) =>
  withoutMetadata(await lambda.getFunctionConfiguration({ FunctionName }));

const account = async () =>
  (await new STS({ region }).getCallerIdentity({})).Account!;

test("a new function has no reserved concurrency: GetFunctionConcurrency answers with no ReservedConcurrentExecutions, GetFunction with no Concurrency, and DeleteFunctionConcurrency of it succeeds", async () => {
  const FunctionName = (
    await createFunction("concurrency-default", await role("concurrency"))
  ).FunctionName!;
  expect(await reads(FunctionName)).toEqual({
    own: {},
    Concurrency: "omitted",
  });
  expect(
    withoutMetadata(await lambda.deleteFunctionConcurrency({ FunctionName })),
  ).toEqual({});
  expect(await reads(FunctionName)).toEqual({
    own: {},
    Concurrency: "omitted",
  });
});

test("PutFunctionConcurrency of a Pending function sets ReservedConcurrentExecutions and answers with it, GetFunctionConcurrency and GetFunction read each new value at once, 0 included, DeleteFunctionConcurrency removes it, and each call on an Active function changes RevisionId and nothing else of its configuration", async () => {
  const created = await createFunction(
    "concurrency-set",
    await role("concurrency-set"),
  );
  const FunctionName = created.FunctionName!;

  const put = async (ReservedConcurrentExecutions: number) => {
    expect(
      withoutMetadata(
        await lambda.putFunctionConcurrency({
          FunctionName,
          ReservedConcurrentExecutions,
        }),
      ),
    ).toEqual({ ReservedConcurrentExecutions });
    expect(await reads(FunctionName)).toEqual({
      own: { ReservedConcurrentExecutions },
      Concurrency: { ReservedConcurrentExecutions },
    });
  };

  // The function is still being created.
  expect(created.State).toBe("Pending");
  await put(2);
  expect((await lambda.getFunctionConfiguration({ FunctionName })).State).toBe(
    "Pending",
  );

  // Becoming Active changes RevisionId, so the rest waits for it first.
  await waitReady(FunctionName);
  // Each call changes RevisionId and nothing else of the configuration.
  const changesOnlyRevision = async (act: () => Promise<unknown>) => {
    const before = await configuration(FunctionName);
    expect(await configuration(FunctionName)).toEqual(before);
    await act();
    const after = await configuration(FunctionName);
    expect(after.RevisionId).not.toBe(before.RevisionId);
    expect({ ...after, RevisionId: "" }).toEqual({
      ...before,
      RevisionId: "",
    });
  };
  for (const ReservedConcurrentExecutions of [1, 0]) {
    await changesOnlyRevision(() => put(ReservedConcurrentExecutions));
  }

  await changesOnlyRevision(async () => {
    expect(
      withoutMetadata(await lambda.deleteFunctionConcurrency({ FunctionName })),
    ).toEqual({});
  });
  expect(await reads(FunctionName)).toEqual({
    own: {},
    Concurrency: "omitted",
  });
});

test("PutFunctionConcurrency refuses a negative ReservedConcurrentExecutions with ValidationException (400), and changes nothing", async () => {
  const FunctionName = (
    await createFunction("concurrency-negative", await role("concurrency-neg"))
  ).FunctionName!;
  await lambda.putFunctionConcurrency({
    FunctionName,
    ReservedConcurrentExecutions: 1,
  });
  expectError(
    await failure(
      lambda.putFunctionConcurrency({
        FunctionName,
        ReservedConcurrentExecutions: -1,
      }),
    ),
    AwsInvalidInputError,
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'reservedConcurrentExecutions' failed to satisfy constraint: Member must have value greater than or equal to 0",
    },
  );
  expect((await reads(FunctionName)).own).toEqual({
    ReservedConcurrentExecutions: 1,
  });
});

test("PutFunctionConcurrency refuses a ReservedConcurrentExecutions that would leave the account fewer unreserved executions than its minimum, which was 40 on an account whose limit is 400, with InvalidParameterValueException (400) that gives the minimum, and changes nothing", async () => {
  // The function has no reservation and every request here is refused, so the
  // test reserves none of the account's executions.
  const FunctionName = (
    await createFunction("concurrency-over", await role("concurrency-over"))
  ).FunctionName!;
  const settings = async () => (await sdk.getAccountSettings({})).AccountLimit!;
  const entry = {
    kind: "invalid input",
    code: "InvalidParameterValueException",
    status: 400,
    message:
      "Specified ReservedConcurrentExecutions for function decreases account's UnreservedConcurrentExecution below its minimum value of [{minimum}].",
  };
  // Returns the minimum that the refusal gives.
  const refuse = async (ReservedConcurrentExecutions: number) => {
    const error = await failure(
      lambda
        .putFunctionConcurrency({ FunctionName, ReservedConcurrentExecutions })
        // Another workload can release executions between the read of the
        // account's settings and this call, so that the call is accepted. The
        // reservation is then released at once, and the test fails.
        .then(() => lambda.deleteFunctionConcurrency({ FunctionName })),
    );
    expectError(error, AwsInvalidInputError, entry);
    expect(await reads(FunctionName)).toEqual({
      own: {},
      Concurrency: "omitted",
    });
    return Number(/\[(\d+)\]\.$/.exec(error.message)![1]);
  };

  // Reserving every unreserved execution leaves none.
  const limits = await settings();
  const minimum = await refuse(limits.UnreservedConcurrentExecutions!);
  expect({ limit: limits.ConcurrentExecutions, minimum }).toEqual({
    limit: 400,
    minimum: 40,
  });
  // Leaving one fewer than the minimum is refused too.
  const { UnreservedConcurrentExecutions } = await settings();
  expect(await refuse(UnreservedConcurrentExecutions! - minimum + 1)).toBe(
    minimum,
  );
});

test("PutFunctionConcurrency and DeleteFunctionConcurrency are accepted while an update is InProgress, and the reads show their change at once", async () => {
  const FunctionName = (
    await createFunction("concurrency-busy", await role("concurrency-busy"))
  ).FunctionName!;
  await waitReady(FunctionName);
  // Starts an update, makes the call while the update is InProgress, and
  // returns the reservation that is read then.
  const duringUpdate = async (call: () => Promise<unknown>) => {
    const updated = await lambda.updateFunctionConfiguration({
      FunctionName,
      Description: `d${Date.now()}`,
    });
    expect(updated.LastUpdateStatus).toBe("InProgress");
    await call();
    const read = await reads(FunctionName);
    expect((await configuration(FunctionName)).LastUpdateStatus).toBe(
      "InProgress",
    );
    await waitReady(FunctionName);
    return read;
  };
  expect(
    await duringUpdate(() =>
      lambda.putFunctionConcurrency({
        FunctionName,
        ReservedConcurrentExecutions: 1,
      }),
    ),
  ).toEqual({
    own: { ReservedConcurrentExecutions: 1 },
    Concurrency: { ReservedConcurrentExecutions: 1 },
  });
  expect(
    await duringUpdate(() =>
      lambda.deleteFunctionConcurrency({ FunctionName }),
    ),
  ).toEqual({ own: {}, Concurrency: "omitted" });
});

test("PutFunctionConcurrency, GetFunctionConcurrency and DeleteFunctionConcurrency refuse a function that doesn't exist with ResourceNotFoundException (404) 'Function not found: {FunctionArn}', which PutFunctionConcurrency and DeleteFunctionConcurrency qualify with :$LATEST", async () => {
  // No function is created: each call names a function that no run uses.
  const FunctionName = name("not-found");
  const entry = {
    kind: "not found",
    code: "ResourceNotFoundException",
    status: 404,
    message: "Function not found: {FunctionArn}",
  };
  const calls = {
    PutFunctionConcurrency: () =>
      lambda.putFunctionConcurrency({
        FunctionName,
        ReservedConcurrentExecutions: 1,
      }),
    GetFunctionConcurrency: () =>
      lambda.getFunctionConcurrency({ FunctionName }),
    DeleteFunctionConcurrency: () =>
      lambda.deleteFunctionConcurrency({ FunctionName }),
  };
  const messages: Record<string, string> = {};
  for (const [call, make] of Object.entries(calls)) {
    const error = await failure(make());
    expectError(error, AwsNotFoundError, entry);
    messages[call] = error.message;
  }
  const arn = `arn:aws:lambda:${region}:${await account()}:function:${FunctionName}`;
  expect(messages).toEqual({
    PutFunctionConcurrency: `Function not found: ${arn}:$LATEST`,
    GetFunctionConcurrency: `Function not found: ${arn}`,
    DeleteFunctionConcurrency: `Function not found: ${arn}:$LATEST`,
  });
});
