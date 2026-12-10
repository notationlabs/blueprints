import { createHash, randomBytes } from "node:crypto";
import { beforeAll, expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/lambda/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  failure,
  functions,
  lambda,
  nodeZip,
  roles,
  sdk,
  waitReady,
} from "../helpers.ts";
import { refusedCreate } from "./helpers-config.ts";

const role = roles();
const createFunction = functions();
let Role: string;

beforeAll(async () => {
  Role = await role("code-update");
});

const sha256 = (bytes: Uint8Array) =>
  createHash("sha256").update(bytes).digest("base64");

test("UpdateFunctionCode with a new zip changes CodeSha256 and CodeSize, and with DryRun answers the new code's CodeSha256 without changing the function", async () => {
  const first = nodeZip("first");
  const created = await createFunction("code-update", Role, {
    Code: { ZipFile: first },
  });
  const FunctionName = created.FunctionName!;
  expect(created.CodeSha256).toBe(sha256(first));
  expect(created.CodeSize).toBe(first.length);
  const before = await waitReady(FunctionName);

  const dry = nodeZip("dry-run, longer");
  const dryRun = await lambda.updateFunctionCode({
    FunctionName,
    ZipFile: dry,
    DryRun: true,
  });
  expect(dryRun.CodeSha256).toBe(sha256(dry));
  expect(dryRun.CodeSize).toBe(dry.length);
  const afterDryRun = await waitReady(FunctionName);
  expect(afterDryRun.CodeSha256).toBe(before.CodeSha256);
  expect(afterDryRun.CodeSize).toBe(before.CodeSize);
  expect(afterDryRun.RevisionId).toBe(before.RevisionId);

  const second = nodeZip("second, longer");
  const updated = await lambda.updateFunctionCode({
    FunctionName,
    ZipFile: second,
  });
  expect(updated.CodeSha256).toBe(sha256(second));
  expect(updated.CodeSize).toBe(second.length);
  const read = await waitReady(FunctionName);
  expect(read.CodeSha256).toBe(sha256(second));
  expect(read.CodeSize).toBe(second.length);
  expect(read.CodeSize).not.toBe(before.CodeSize);
});

test("a ZipFile that isn't a zip archive is refused by CreateFunction and UpdateFunctionCode", async () => {
  const FunctionName = (await createFunction("code-invalid", Role))
    .FunctionName!;
  const entry = {
    kind: "invalid input",
    code: "InvalidParameterValueException",
    status: 400,
    message:
      "Could not unzip uploaded file. Please check your file, then try to upload again.",
  };
  const ZipFile = new Uint8Array(randomBytes(100));
  expectError(
    await refusedCreate(Role, { Code: { ZipFile } }, createFunction.track),
    AwsInvalidInputError,
    entry,
  );
  const before = await waitReady(FunctionName);
  expectError(
    await failure(lambda.updateFunctionCode({ FunctionName, ZipFile })),
    AwsInvalidInputError,
    entry,
  );
  expect((await waitReady(FunctionName)).CodeSha256).toBe(before.CodeSha256);
});

test("CreateFunction with Publish true answers Version 1 with the unqualified FunctionArn, and the function has the versions $LATEST and 1", async () => {
  const created = await createFunction("code-publish", Role, {
    Publish: true,
  });
  const FunctionName = created.FunctionName!;
  expect(created.Version).toBe("1");
  expect(created.FunctionArn).toMatch(new RegExp(`:function:${FunctionName}$`));
  const { Versions } = await sdk.listVersionsByFunction({ FunctionName });
  expect(Versions!.map((v) => v.Version)).toEqual(["$LATEST", "1"]);
});
