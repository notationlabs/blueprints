import { test } from "vitest";
import {
  AwsInvalidInputError,
  AwsNotFoundError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { name } from "../helpers.ts";
import { cloudfront, failure, stores } from "./helpers.ts";

const create = stores();

test("CreateKeyValueStore without a tag Key returns InternalFailure 500 and creates no resource", async () => {
  const Name = name("tag-key");
  const Tags = { Items: [{ Value: "without-key" }] } as never;
  expectError(await failure(create({ Name, Tags })), AwsInvalidInputError, {
    kind: "invalid input",
    code: "InternalFailure",
    status: 500,
    message: "UnknownError",
  });
  expectError(
    await failure(cloudfront.describeKeyValueStore({ Name })),
    AwsNotFoundError,
    {
      kind: "not found",
      code: "EntityNotFound",
      status: 404,
    },
  );
});
