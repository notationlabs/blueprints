import { test } from "vitest";
import {
  AwsInvalidInputError,
  AwsNotFoundError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { name } from "../helpers.ts";
import {
  ALLOW,
  bytes,
  cloudfront,
  connectionFunctions,
  failure,
} from "./helpers.ts";

const create = connectionFunctions();

test("CreateConnectionFunction and UpdateConnectionFunction require Quantity and each association's KeyValueStoreARN", async () => {
  const created = await create();
  for (const KeyValueStoreAssociations of [
    { Items: [] },
    { Quantity: 1, Items: [{}] },
  ]) {
    const request = {
      ConnectionFunctionConfig: {
        Comment: "",
        Runtime: "cloudfront-js-2.0",
        KeyValueStoreAssociations,
      },
      ConnectionFunctionCode: bytes(ALLOW),
    };
    for (const call of [
      () => create(request as never),
      () =>
        cloudfront.updateConnectionFunction({
          Id: created.ConnectionFunctionSummary!.Id,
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

test("CreateConnectionFunction without a tag Key returns InternalFailure 500 and creates no resource", async () => {
  const Name = name("tag-key");
  const Tags = { Items: [{ Value: "without-key" }] } as never;
  expectError(await failure(create({ Name, Tags })), AwsInvalidInputError, {
    kind: "invalid input",
    code: "InternalFailure",
    status: 500,
    message: "UnknownError",
  });
  expectError(
    await failure(cloudfront.describeConnectionFunction({ Identifier: Name })),
    AwsNotFoundError,
    {
      kind: "not found",
      code: "EntityNotFound",
      status: 404,
    },
  );
});
