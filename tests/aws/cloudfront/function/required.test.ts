import { test } from "vitest";
import {
  AwsInvalidInputError,
  AwsNotFoundError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { name } from "../helpers.ts";
import { cloudfront, code, failure, functions } from "./helpers.ts";

const create = functions();

test("CreateFunction and UpdateFunction require Quantity and each association's KeyValueStoreARN", async () => {
  const created = await create();
  for (const KeyValueStoreAssociations of [
    { Items: [] },
    { Quantity: 1, Items: [{}] },
  ]) {
    const request = {
      FunctionConfig: {
        Comment: "",
        Runtime: "cloudfront-js-2.0",
        KeyValueStoreAssociations,
      },
      FunctionCode: code(),
    };
    for (const call of [
      () => create(request as never),
      () =>
        cloudfront.updateFunction({
          Name: created.FunctionSummary!.Name,
          IfMatch: created.ETag,
          ...request,
        } as never),
    ]) {
      expectError(await failure(call()), AwsInvalidInputError, {
        kind: "invalid input",
        code: "MalformedXML",
        status: 400,
      });
    }
  }
});

test("CreateFunction without a tag Key returns InternalFailure 500 and creates no resource", async () => {
  const Name = name("tag-key");
  const Tags = { Items: [{ Value: "without-key" }] } as never;
  expectError(await failure(create({ Name, Tags })), AwsInvalidInputError, {
    kind: "invalid input",
    code: "InternalFailure",
    status: 500,
    message: "UnknownError",
  });
  expectError(
    await failure(cloudfront.describeFunction({ Name })),
    AwsNotFoundError,
    {
      kind: "not found",
      code: "NoSuchFunctionExists",
      status: 404,
    },
  );
});
