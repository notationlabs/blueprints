import { setTimeout as sleep } from "node:timers/promises";
import { expect, test } from "vitest";
import { AwsPreconditionError } from "../../../../blueprints/aws/lambda/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  failure,
  functions,
  lambda,
  nodeZip,
  roles,
  waitReady,
  withoutMetadata,
} from "../helpers.ts";

const role = roles();
const createFunction = functions();
let rolePromise: Promise<string> | undefined;
const getRole = () => (rolePromise ??= role("revision"));

const stale = {
  kind: "refused",
  code: "PreconditionFailedException",
  status: 412,
  message:
    "The Revision Id provided does not match the latest Revision Id. Call the GetFunction/GetAlias API to retrieve the latest Revision Id",
};

// The RevisionIds that GetFunctionConfiguration reads until the function is
// Active with no update in progress, in order, without repeats.
async function revisionsUntilReady(FunctionName: string, first: string) {
  const seen = [first];
  for (;;) {
    const config = await lambda.getFunctionConfiguration({ FunctionName });
    if (config.RevisionId !== seen.at(-1)) seen.push(config.RevisionId!);
    if (config.State === "Active" && config.LastUpdateStatus !== "InProgress") {
      return seen;
    }
    await sleep(500);
  }
}

test("UpdateFunctionConfiguration and UpdateFunctionCode with a stale RevisionId, or one that was never given, are refused with PreconditionFailedException 412 'The Revision Id provided does not match the latest Revision Id. Call the GetFunction/GetAlias API to retrieve the latest Revision Id', and change nothing", async () => {
  const created = await createFunction("revision-stale", await getRole());
  const name = created.FunctionName!;
  const before = await waitReady(name);
  // The RevisionId of CreateFunction's answer is stale once the function is
  // Active.
  expect(before.RevisionId).not.toBe(created.RevisionId);

  for (const RevisionId of [created.RevisionId!, "not-a-revision"]) {
    expectError(
      await failure(
        lambda.updateFunctionConfiguration({
          FunctionName: name,
          Description: "x",
          RevisionId,
        }),
      ),
      AwsPreconditionError,
      stale,
    );
    expectError(
      await failure(
        lambda.updateFunctionCode({
          FunctionName: name,
          ZipFile: nodeZip("x"),
          RevisionId,
        }),
      ),
      AwsPreconditionError,
      stale,
    );
  }
  expect(
    withoutMetadata(
      await lambda.getFunctionConfiguration({ FunctionName: name }),
    ),
  ).toEqual(withoutMetadata(before));
});

test("RevisionId changes when the function goes from Pending to Active, when an update is accepted, and again when the update completes; an update with the current RevisionId succeeds", async () => {
  const created = await createFunction("revision-change", await getRole());
  const name = created.FunctionName!;

  // Pending to Active: one new RevisionId.
  const creating = await revisionsUntilReady(name, created.RevisionId!);
  expect(creating).toHaveLength(2);
  const active = creating[1];

  // An update with the current RevisionId is accepted, with a new one.
  const config = await lambda.updateFunctionConfiguration({
    FunctionName: name,
    Description: "x",
    RevisionId: active,
  });
  expect(config.RevisionId).not.toBe(active);
  // The update completes with another new RevisionId.
  const configUpdate = await revisionsUntilReady(name, config.RevisionId!);
  expect(configUpdate).toHaveLength(2);
  expect(new Set([active, ...configUpdate]).size).toBe(3);

  const code = await lambda.updateFunctionCode({
    FunctionName: name,
    ZipFile: nodeZip("x"),
    RevisionId: configUpdate[1],
  });
  expect(code.RevisionId).not.toBe(configUpdate[1]);
  const codeUpdate = await revisionsUntilReady(name, code.RevisionId!);
  expect(codeUpdate).toHaveLength(2);
  expect(new Set([...configUpdate, ...codeUpdate]).size).toBe(4);
});
