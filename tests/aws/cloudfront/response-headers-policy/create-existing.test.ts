import { expect, test } from "vitest";
import { AwsAlreadyExistsError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { cloudfront, config, failure, policies } from "./helpers.ts";

const create = policies();

const alreadyExists = {
  kind: "already exists",
  code: "ResponseHeadersPolicyAlreadyExists",
  status: 409,
  message:
    "Another response headers policy with the same name already exists within the aws account.",
};

test("CreateResponseHeadersPolicy with the name of an existing policy is refused with ResponseHeadersPolicyAlreadyExists, whether the config is the same or not, and the existing policy is unchanged", async () => {
  const existing = await create({ Comment: "first" });
  const sent = existing.ResponseHeadersPolicy.ResponseHeadersPolicyConfig;
  for (const again of [sent, { ...sent, Comment: "second" }]) {
    expectError(
      await failure(
        cloudfront.createResponseHeadersPolicy({
          ResponseHeadersPolicyConfig: again,
        }),
      ),
      AwsAlreadyExistsError,
      alreadyExists,
    );
  }
  const read = await cloudfront.getResponseHeadersPolicyConfig({
    Id: existing.ResponseHeadersPolicy.Id,
  });
  expect(read.ResponseHeadersPolicyConfig).toEqual(sent);
  expect(read.ETag).toBe(existing.ETag);
});

test("names are case-sensitive: a policy can be named the upper-case form of another policy's name", async () => {
  const lower = await create();
  const Name =
    lower.ResponseHeadersPolicy.ResponseHeadersPolicyConfig.Name.toUpperCase();
  const upper = await create(config({ Name }), { exact: true });
  expect(upper.ResponseHeadersPolicy.Id).not.toBe(
    lower.ResponseHeadersPolicy.Id,
  );
  expect(upper.ResponseHeadersPolicy.ResponseHeadersPolicyConfig.Name).toBe(
    Name,
  );
});
