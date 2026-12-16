import { expect, test } from "vitest";
import { AwsPreconditionError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { distributions, minimalConfig } from "../distribution/helpers.ts";
import {
  cloudfront,
  config,
  failure,
  policies,
  readConfig,
} from "./helpers.ts";

// Vitest runs afterAll hooks in the reverse order of their registration, so
// the distribution is deleted before the policy that it uses.
const create = policies();
const createDistribution = distributions();

test("DeleteResponseHeadersPolicy of a policy that a distribution's cache behavior uses is refused with ResponseHeadersPolicyInUse (409), and UpdateResponseHeadersPolicy still changes it", async () => {
  const created = await create({ Comment: "in use" });
  const { Id } = created.ResponseHeadersPolicy;
  const { Name } = created.ResponseHeadersPolicy.ResponseHeadersPolicyConfig;
  await createDistribution({
    DefaultCacheBehavior: {
      ...minimalConfig().DefaultCacheBehavior,
      ResponseHeadersPolicyId: Id,
    },
  });

  const inUse = await failure(
    cloudfront.deleteResponseHeadersPolicy({ Id, IfMatch: created.ETag }),
  );
  expectError(inUse, AwsPreconditionError, {
    kind: "refused",
    code: "ResponseHeadersPolicyInUse",
    status: 409,
    message:
      "The specified response headers policy is currently associated with a cache behavior. Please disassociate the policy before deleting.",
  });
  expect((await readConfig(Id)).Comment).toBe("in use");

  const updated = await cloudfront.updateResponseHeadersPolicy({
    Id,
    IfMatch: created.ETag,
    ResponseHeadersPolicyConfig: config({ Name, Comment: "changed in use" }),
  });
  expect(
    updated.ResponseHeadersPolicy.ResponseHeadersPolicyConfig.Comment,
  ).toBe("changed in use");
  expect((await readConfig(Id)).Comment).toBe("changed in use");
});
