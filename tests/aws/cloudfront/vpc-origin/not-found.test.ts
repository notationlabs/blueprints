import { expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsNotFoundError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { cloudfront, failure, missingId, unthrottled } from "./helpers.ts";

const notFound = {
  kind: "not found",
  code: "EntityNotFound",
  status: 404,
  message: "The specified vpc origin does not exist",
} as const;

test("GetVpcOrigin and DeleteVpcOrigin of a VPC origin that doesn't exist are EntityNotFound 404 'The specified vpc origin does not exist'", async () => {
  expectError(
    await failure(
      unthrottled(() => cloudfront.getVpcOrigin({ Id: missingId })),
    ),
    AwsNotFoundError,
    notFound,
  );
  expectError(
    await failure(
      unthrottled(() =>
        cloudfront.deleteVpcOrigin({
          Id: missingId,
          IfMatch: "E2QWRUHAPOMQZL",
        }),
      ),
    ),
    AwsNotFoundError,
    notFound,
  );
});

test("GetVpcOrigin of an Id that isn't in the format of a VPC origin's is InvalidArgument 'Id format is invalid'", async () => {
  expectError(
    await failure(unthrottled(() => cloudfront.getVpcOrigin({ Id: "nope" }))),
    AwsInvalidInputError,
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "Id format is invalid",
    },
  );
});

test("DeleteVpcOrigin with an empty IfMatch is InvalidIfMatchVersion 'The If-Match version is missing or not valid for the resource.', before it looks for the VPC origin", async () => {
  const error = await failure(
    unthrottled(() =>
      cloudfront.deleteVpcOrigin({ Id: missingId, IfMatch: "" }),
    ),
  );
  expectError(error, AwsInvalidInputError, {
    kind: "invalid input",
    code: "InvalidIfMatchVersion",
    status: 400,
    message: "The If-Match version is missing or not valid for the resource.",
  });
  expect(error.code).not.toBe("EntityNotFound");
});
