import { expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { cloudfront, failure, unthrottled } from "./helpers.ts";

test("ListVpcOrigins answers at most 100 VPC origins a page: MaxItems over 100 answers MaxItems 100, and MaxItems 0 an empty page", async () => {
  const big = await unthrottled(() =>
    cloudfront.listVpcOrigins({ MaxItems: 1000 }),
  );
  expect(big.VpcOriginList!.MaxItems).toBe(100);
  const empty = await unthrottled(() =>
    cloudfront.listVpcOrigins({ MaxItems: 0 }),
  );
  expect(empty.VpcOriginList).toMatchObject({
    MaxItems: 0,
    Quantity: 0,
    Items: [],
  });
});

test("ListVpcOrigins with a made-up Marker is EntityNotFound 404 'The request contains an invalid marker.'", async () => {
  expectError(
    await failure(
      unthrottled(() => cloudfront.listVpcOrigins({ Marker: "bogus" })),
    ),
    AwsInvalidInputError,
    {
      kind: "invalid input",
      code: "EntityNotFound",
      status: 404,
      message: "The request contains an invalid marker.",
    },
  );
});
