import { expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsPreconditionError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  cloudfront,
  config,
  failure,
  policies,
  readConfig,
} from "./helpers.ts";

const create = policies();

const invalidIfMatch = {
  kind: "invalid input",
  code: "InvalidIfMatchVersion",
  status: 400,
  message: "The If-Match version is missing or not valid for the resource.",
};

const preconditionFailed = {
  kind: "refused",
  code: "PreconditionFailed",
  status: 412,
  message:
    "The request failed because it didn't meet the preconditions for this operation.",
};

test("UpdateResponseHeadersPolicy and DeleteResponseHeadersPolicy without IfMatch, or with a value that isn't an ETag, are refused with InvalidIfMatchVersion, and with an earlier ETag with PreconditionFailed, and the policy is unchanged", async () => {
  const created = await create({ Comment: "first" });
  const { Id } = created.ResponseHeadersPolicy;
  const { Name } = created.ResponseHeadersPolicy.ResponseHeadersPolicyConfig;
  const stale = created.ETag;
  const updated = await cloudfront.updateResponseHeadersPolicy({
    Id,
    IfMatch: stale,
    ResponseHeadersPolicyConfig: config({ Name, Comment: "second" }),
  });
  const current = await readConfig(Id);
  const change = config({ Name, Comment: "third" });

  for (const IfMatch of [undefined as never, "EXXXXXXXXXXXXX"]) {
    expectError(
      await failure(
        cloudfront.updateResponseHeadersPolicy({
          Id,
          IfMatch,
          ResponseHeadersPolicyConfig: change,
        }),
      ),
      AwsInvalidInputError,
      invalidIfMatch,
    );
    expectError(
      await failure(cloudfront.deleteResponseHeadersPolicy({ Id, IfMatch })),
      AwsInvalidInputError,
      invalidIfMatch,
    );
  }
  expectError(
    await failure(
      cloudfront.updateResponseHeadersPolicy({
        Id,
        IfMatch: stale,
        ResponseHeadersPolicyConfig: change,
      }),
    ),
    AwsPreconditionError,
    preconditionFailed,
  );
  expectError(
    await failure(
      cloudfront.deleteResponseHeadersPolicy({ Id, IfMatch: stale }),
    ),
    AwsPreconditionError,
    preconditionFailed,
  );

  const read = await cloudfront.getResponseHeadersPolicyConfig({ Id });
  expect(read.ResponseHeadersPolicyConfig).toEqual(current);
  expect(read.ResponseHeadersPolicyConfig.Comment).toBe("second");
  expect(read.ETag).toBe(updated.ETag);
});
