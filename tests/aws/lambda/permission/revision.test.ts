import { expect, test } from "vitest";
import { AwsPreconditionError } from "../../../../blueprints/aws/lambda/index.ts";
import { failure, lambda } from "../helpers.ts";
import { accountId, expectEntry, resources, statements } from "./helpers.ts";

const { createFunction } = resources();

const stale = {
  kind: "refused",
  code: "PreconditionFailedException",
  status: 412,
  message:
    "The Revision Id provided does not match the latest Revision Id. Call the GetPolicy API to retrieve the latest Revision Id",
};

test("the policy's RevisionId changes with each added or removed statement and not between reads; AddPermission and RemovePermission with the current one succeed, and with a stale or made-up one are PreconditionFailedException 412 and change nothing", async () => {
  const account = await accountId();
  const { FunctionName } = await createFunction("perm-revision");
  const F = FunctionName!;
  const add = (StatementId: string, RevisionId?: string) =>
    lambda.addPermission({
      FunctionName: F,
      StatementId,
      Action: "lambda:InvokeFunction",
      Principal: account,
      RevisionId,
    });
  const revision = async () =>
    (await lambda.getPolicy({ FunctionName: F })).RevisionId;

  // On a function without a policy, any RevisionId is stale.
  expectEntry(
    await failure(add("one", "00000000-0000-0000-0000-000000000000")),
    AwsPreconditionError,
    stale,
  );

  await add("one");
  const first = await revision();
  expect(await revision()).toBe(first);

  await add("two", first);
  const second = await revision();
  expect(second).not.toBe(first);

  expectEntry(await failure(add("three", first)), AwsPreconditionError, stale);
  for (const RevisionId of [first, "not-a-revision"]) {
    expectEntry(
      await failure(
        lambda.removePermission({
          FunctionName: F,
          StatementId: "one",
          RevisionId,
        }),
      ),
      AwsPreconditionError,
      stale,
    );
  }
  expect(await revision()).toBe(second);
  expect((await statements(F)).map((s) => s.Sid)).toEqual(["one", "two"]);

  await lambda.removePermission({
    FunctionName: F,
    StatementId: "two",
    RevisionId: second,
  });
  const third = await revision();
  expect([first, second]).not.toContain(third);
  expect((await statements(F)).map((s) => s.Sid)).toEqual(["one"]);
});
