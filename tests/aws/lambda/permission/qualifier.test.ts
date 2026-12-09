import { beforeAll, expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsNotFoundError,
} from "../../../../blueprints/aws/lambda/index.ts";
import { failure, lambda, sdk } from "../helpers.ts";
import {
  accountId,
  expectEntry,
  noPolicy,
  resources,
  statements,
} from "./helpers.ts";

const { createFunction } = resources();

let account: string;
let FunctionName: string;
let FunctionArn: string;
let version: string;

beforeAll(async () => {
  account = await accountId();
  const created = await createFunction("perm-qualifier");
  FunctionName = created.FunctionName!;
  FunctionArn = created.FunctionArn!;
  version = (await sdk.publishVersion({ FunctionName })).Version!;
  await sdk.createAlias({
    FunctionName,
    Name: "live",
    FunctionVersion: version,
  });
}, 120_000);

const add = (StatementId: string, Qualifier?: string) =>
  lambda.addPermission({
    FunctionName,
    Qualifier,
    StatementId,
    Action: "lambda:InvokeFunction",
    Principal: account,
  });

test("a statement with Qualifier, a version or an alias, has the qualified ARN as Resource and is only in the policy that GetPolicy reads with that qualifier; RemovePermission removes it only with the qualifier", async () => {
  // A policy of the unqualified function too, so that it can be read.
  await add("unqualified");
  const { Statement: onVersion } = await add("on-version", version);
  const { Statement: onAlias } = await add("on-alias", "live");
  expect(JSON.parse(onVersion).Resource).toBe(`${FunctionArn}:${version}`);
  expect(JSON.parse(onAlias).Resource).toBe(`${FunctionArn}:live`);

  expect(await statements(FunctionName, version)).toEqual([
    JSON.parse(onVersion),
  ]);
  expect(await statements(FunctionName, "live")).toEqual([JSON.parse(onAlias)]);
  expect((await statements(FunctionName)).map((s) => s.Sid)).toEqual([
    "unqualified",
  ]);

  expectEntry(
    await failure(
      lambda.removePermission({ FunctionName, StatementId: "on-alias" }),
    ),
    AwsNotFoundError,
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 404,
      message: "Statement on-alias is not found in resource policy.",
    },
  );
  await lambda.removePermission({
    FunctionName,
    Qualifier: "live",
    StatementId: "on-alias",
  });
  // The alias's policy had one statement, so it has none.
  expectEntry(
    await failure(lambda.getPolicy({ FunctionName, Qualifier: "live" })),
    AwsNotFoundError,
    noPolicy,
  );
  expect(await statements(FunctionName, version)).toEqual([
    JSON.parse(onVersion),
  ]);
});

test("AddPermission with Qualifier $LATEST is InvalidParameterValueException 400 'We currently do not support adding policies for $LATEST.'; GetPolicy with it is 'The resource you requested does not exist.' and RemovePermission 'No policy is associated with the given resource.'", async () => {
  expectEntry(await failure(add("latest", "$LATEST")), AwsInvalidInputError, {
    kind: "invalid input",
    code: "InvalidParameterValueException",
    status: 400,
    message: "We currently do not support adding policies for $LATEST.",
  });
  expectEntry(
    await failure(lambda.getPolicy({ FunctionName, Qualifier: "$LATEST" })),
    AwsNotFoundError,
    noPolicy,
  );
  expectEntry(
    await failure(
      lambda.removePermission({
        FunctionName,
        Qualifier: "$LATEST",
        StatementId: "latest",
      }),
    ),
    AwsNotFoundError,
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 404,
      message: "No policy is associated with the given resource.",
    },
  );
});

test("a qualifier that doesn't exist is ResourceNotFoundException 404: 'Cannot find alias arn: {arn}' for a name and 'Function not found: {arn}' for a version number on AddPermission, 'Cannot find alias arn: {arn}' for a name on RemovePermission, and 'The resource you requested does not exist.' on GetPolicy", async () => {
  const alias = await failure(add("missing-alias", "nope"));
  expect(alias.message).toBe(`Cannot find alias arn: ${FunctionArn}:nope`);
  expectEntry(alias, AwsInvalidInputError, {
    kind: "invalid input",
    code: "ResourceNotFoundException",
    status: 404,
    message: "Cannot find alias arn: {arn}",
  });

  const removed = await failure(
    lambda.removePermission({
      FunctionName,
      Qualifier: "nope",
      StatementId: "missing-alias",
    }),
  );
  expect(removed.message).toBe(`Cannot find alias arn: ${FunctionArn}:nope`);
  // RemovePermission names the permission itself, which can't exist on an
  // alias that doesn't.
  expectEntry(removed, AwsNotFoundError, {
    kind: "not found",
    code: "ResourceNotFoundException",
    status: 404,
    message: "Cannot find alias arn: {arn}",
  });

  const numbered = await failure(add("missing-version", "99"));
  expect(numbered.message).toBe(`Function not found: ${FunctionArn}:99`);
  expectEntry(numbered, AwsInvalidInputError, {
    kind: "invalid input",
    code: "ResourceNotFoundException",
    status: 404,
    message: "Function not found: {arn}",
  });

  expectEntry(
    await failure(lambda.getPolicy({ FunctionName, Qualifier: "nope" })),
    AwsNotFoundError,
    noPolicy,
  );
});
