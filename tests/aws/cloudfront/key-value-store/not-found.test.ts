import { expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsNotFoundError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { name } from "../helpers.ts";
import {
  cloudfront,
  entityNotFound,
  failure,
  FIRST_ETAG,
  invalidArgument,
} from "./helpers.ts";

test("DescribeKeyValueStore, UpdateKeyValueStore and DeleteKeyValueStore of a name that no store has are refused with EntityNotFound 404, and of a name that isn't valid with InvalidArgument 400 'Invalid parameter received.'", async () => {
  const calls = (Name: string) => [
    () => cloudfront.describeKeyValueStore({ Name }),
    () =>
      cloudfront.updateKeyValueStore({
        Name,
        IfMatch: FIRST_ETAG,
        Comment: "",
      }),
    () => cloudfront.deleteKeyValueStore({ Name, IfMatch: FIRST_ETAG }),
  ];
  for (const call of calls(name("kvs-missing"))) {
    expectError(await failure(call()), AwsNotFoundError, entityNotFound);
  }
  for (const call of calls("bad name!")) {
    expectError(await failure(call()), AwsInvalidInputError, {
      ...invalidArgument,
      message: "Invalid parameter received.",
    });
  }
});
