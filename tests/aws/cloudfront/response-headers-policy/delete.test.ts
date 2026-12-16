import { expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsNotFoundError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  cloudfront,
  config,
  failure,
  FIRST_ETAG,
  MISSING_ID,
  policies,
} from "./helpers.ts";

const create = policies();

const noSuchPolicy = {
  kind: "not found",
  code: "NoSuchResponseHeadersPolicy",
  status: 404,
  message: "The specified response headers policy does not exist.",
};

test("DeleteResponseHeadersPolicy removes the policy at once: GetResponseHeadersPolicy, GetResponseHeadersPolicyConfig, UpdateResponseHeadersPolicy and DeleteResponseHeadersPolicy then give NoSuchResponseHeadersPolicy, and ListResponseHeadersPolicies no longer lists it", async () => {
  const created = await create();
  const { Id } = created.ResponseHeadersPolicy;
  const sent = created.ResponseHeadersPolicy.ResponseHeadersPolicyConfig;
  await cloudfront.deleteResponseHeadersPolicy({ Id, IfMatch: created.ETag });

  expectError(
    await failure(cloudfront.getResponseHeadersPolicy({ Id })),
    AwsNotFoundError,
    noSuchPolicy,
  );
  expectError(
    await failure(cloudfront.getResponseHeadersPolicyConfig({ Id })),
    AwsNotFoundError,
    noSuchPolicy,
  );
  expectError(
    await failure(
      cloudfront.updateResponseHeadersPolicy({
        Id,
        IfMatch: created.ETag,
        ResponseHeadersPolicyConfig: sent,
      }),
    ),
    AwsNotFoundError,
    noSuchPolicy,
  );
  expectError(
    await failure(
      cloudfront.deleteResponseHeadersPolicy({ Id, IfMatch: created.ETag }),
    ),
    AwsNotFoundError,
    noSuchPolicy,
  );
  const listed = await cloudfront.listResponseHeadersPolicies({
    Type: "custom",
  });
  expect(
    (listed.ResponseHeadersPolicyList.Items ?? []).map(
      (i) => i.ResponseHeadersPolicy.Id,
    ),
  ).not.toContain(Id);
});

test("the name of a deleted policy can be used again at once, by a new policy with a new Id", async () => {
  const first = await create();
  const { Id } = first.ResponseHeadersPolicy;
  const { Name } = first.ResponseHeadersPolicy.ResponseHeadersPolicyConfig;
  await cloudfront.deleteResponseHeadersPolicy({ Id, IfMatch: first.ETag });
  const second = await create(config({ Name, Comment: "again" }), {
    exact: true,
  });
  expect(second.ResponseHeadersPolicy.Id).not.toBe(Id);
  expect(second.ResponseHeadersPolicy.ResponseHeadersPolicyConfig.Name).toBe(
    Name,
  );
  expect(second.ETag).toBe(FIRST_ETAG);
});

test("calls on an Id that no policy has give NoSuchResponseHeadersPolicy, and GetResponseHeadersPolicy on an Id that isn't a UUID gives it with the message 'Id format is invalid'", async () => {
  expectError(
    await failure(cloudfront.getResponseHeadersPolicy({ Id: MISSING_ID })),
    AwsNotFoundError,
    noSuchPolicy,
  );
  expectError(
    await failure(
      cloudfront.getResponseHeadersPolicyConfig({ Id: MISSING_ID }),
    ),
    AwsNotFoundError,
    noSuchPolicy,
  );
  expectError(
    await failure(
      cloudfront.updateResponseHeadersPolicy({
        Id: MISSING_ID,
        IfMatch: FIRST_ETAG,
        ResponseHeadersPolicyConfig: config(),
      }),
    ),
    AwsNotFoundError,
    noSuchPolicy,
  );
  expectError(
    await failure(
      cloudfront.deleteResponseHeadersPolicy({
        Id: MISSING_ID,
        IfMatch: FIRST_ETAG,
      }),
    ),
    AwsNotFoundError,
    noSuchPolicy,
  );
  expectError(
    await failure(cloudfront.getResponseHeadersPolicy({ Id: "not-a-uuid" })),
    AwsNotFoundError,
    { ...noSuchPolicy, message: "Id format is invalid" },
  );
});

test("DeleteResponseHeadersPolicy without IfMatch on an Id that no policy has gives InvalidIfMatchVersion, not NoSuchResponseHeadersPolicy", async () => {
  expectError(
    await failure(
      cloudfront.deleteResponseHeadersPolicy({ Id: MISSING_ID } as never),
    ),
    AwsInvalidInputError,
    {
      kind: "invalid input",
      code: "InvalidIfMatchVersion",
      status: 400,
      message: "The If-Match version is missing or not valid for the resource.",
    },
  );
});
