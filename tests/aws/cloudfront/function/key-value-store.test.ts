import { expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { stores, waitReady } from "../key-value-store/helpers.ts";
import {
  cloudfront,
  code,
  failure,
  functionInput,
  functions,
  malformed,
} from "./helpers.ts";

// The stores are registered first, so that their afterAll runs after the
// functions' afterAll: a store can't be deleted while a function uses it.
const store = stores();
const fn = functions();

// Two stores that are ready to be associated.
async function twoStores() {
  const [a, b] = await Promise.all([store(), store()]);
  await waitReady(a.KeyValueStore.Name);
  await waitReady(b.KeyValueStore.Name);
  return [a.KeyValueStore.ARN, b.KeyValueStore.ARN] as const;
}

const associations = (arns: readonly string[], Quantity = arns.length) => ({
  Quantity,
  Items: arns.map((KeyValueStoreARN) => ({ KeyValueStoreARN })),
});

// The FunctionConfig that ListFunctions answers for the DEVELOPMENT copy of
// the function `Name`.
async function listedConfig(Name: string) {
  let Marker: string | undefined;
  do {
    const { FunctionList } = await cloudfront.listFunctions({
      Stage: "DEVELOPMENT",
      Marker,
    });
    const item = FunctionList!.Items?.find((entry) => entry.Name === Name);
    if (item) return item.FunctionConfig;
    Marker = FunctionList!.NextMarker;
  } while (Marker);
  return undefined;
}

const invalidArgument = (message: string) => ({
  kind: "invalid input",
  code: "InvalidArgument",
  status: 400,
  message,
});

test("CreateFunction and UpdateFunction associate a key value store, which DescribeFunction and ListFunctions answer; UpdateFunction replaces it, and removes it when KeyValueStoreAssociations is omitted or has Quantity 0 and no Items", async () => {
  const [a, b] = await twoStores();
  const config = (arns?: readonly string[]) => ({
    Comment: "",
    Runtime: "cloudfront-js-2.0" as const,
    ...(arns && { KeyValueStoreAssociations: associations(arns) }),
  });
  const created = await fn({ FunctionConfig: config([a]) });
  const { Name } = created.FunctionSummary!;
  expect(created.FunctionSummary!.FunctionConfig).toEqual(config([a]));
  const read = async () =>
    (await cloudfront.describeFunction({ Name })).FunctionSummary!
      .FunctionConfig;
  expect(await read()).toEqual(config([a]));
  expect(await listedConfig(Name)).toEqual({
    Runtime: "cloudfront-js-2.0",
    KeyValueStoreAssociations: associations([a]),
  });

  let ETag = created.ETag;
  for (const [FunctionConfig, expected] of [
    [config([b]), config([b])],
    [config(), config()],
    [config([a]), config([a])],
    [{ ...config(), KeyValueStoreAssociations: { Quantity: 0 } }, config()],
  ] as const) {
    const updated = await cloudfront.updateFunction({
      Name,
      IfMatch: ETag,
      FunctionConfig,
      FunctionCode: code(),
    });
    ETag = updated.ETag;
    expect(updated.FunctionSummary!.FunctionConfig).toEqual(expected);
    expect(await read()).toEqual(expected);
  }
});

test("CreateFunction keeps one association of a key value store that is sent twice", async () => {
  const [a] = await twoStores();
  const created = await fn({
    FunctionConfig: {
      Comment: "",
      Runtime: "cloudfront-js-2.0",
      KeyValueStoreAssociations: associations([a, a]),
    },
  });
  expect(
    created.FunctionSummary!.FunctionConfig.KeyValueStoreAssociations,
  ).toEqual(associations([a]));
});

test("CreateFunction and UpdateFunction refuse two key value stores, a store that doesn't exist, a store with Runtime cloudfront-js-1.0 with InvalidArgument, and an ARN that isn't a store's with MalformedXML", async () => {
  const [a, b] = await twoStores();
  const existing = await fn();
  const { Name } = existing.FunctionSummary!;
  const missing = a.replace(/.{4}$/, "0000");
  for (const [Runtime, arns, entry] of [
    [
      "cloudfront-js-2.0",
      [a, b],
      invalidArgument(
        "The parameter KeyValueStoreAssociations is invalid; too many KeyValueStore associations per Function.",
      ),
    ],
    [
      "cloudfront-js-2.0",
      [missing],
      invalidArgument(
        `The parameter KeyValueStoreAssociationArn is invalid; ${missing} was not found.`,
      ),
    ],
    [
      "cloudfront-js-1.0",
      [a],
      invalidArgument(
        "The parameter KeyValueStoreAssociations is invalid; 'cloudfront-js-2.0' runtime and later support KeyValueStore associations.",
      ),
    ],
    [
      "cloudfront-js-2.0",
      ["nope"],
      {
        ...malformed,
        message:
          "1 validation error detected: Value 'nope' at 'functionConfig.keyValueStoreAssociations.items.1.member.keyValueStoreARN' failed to satisfy constraint: Member must satisfy regular expression pattern: arn:aws(-[a-z]+)*:cloudfront::[0-9]{12}:key-value-store\\/[0-9a-fA-F-]{36}",
      },
    ],
  ] as const) {
    const FunctionConfig = {
      Comment: "",
      Runtime,
      KeyValueStoreAssociations: associations(arns),
    };
    const input = functionInput({ FunctionConfig });
    fn.track(input.Name);
    for (const call of [
      () => cloudfront.createFunction(input),
      () =>
        cloudfront.updateFunction({
          Name,
          IfMatch: existing.ETag,
          FunctionConfig,
          FunctionCode: code(),
        }),
    ]) {
      expectError(await failure(call()), AwsInvalidInputError, entry);
    }
  }
});
