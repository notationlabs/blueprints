import { expect, test } from "vitest";
import {
  AwsPermissionError,
  CloudFront,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { region } from "../helpers.ts";
import {
  config,
  failure,
  policies,
  readConfig,
  retryingThrottled,
} from "./helpers.ts";

const create = policies();

// The default user in .env, which has no CloudFront permissions.
const denied = retryingThrottled(new CloudFront({ region }));

const accessDenied = {
  kind: "permission",
  code: "AccessDenied",
  status: 403,
  message:
    "User: {principal_arn} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {action} action",
};

test("a caller without CloudFront permissions is refused each response headers policy call with AccessDenied (403), whose message names the action and the policy's ARN, and the policy is unchanged", async () => {
  const created = await create({ Comment: "kept" });
  const { Id } = created.ResponseHeadersPolicy;
  const sent = created.ResponseHeadersPolicy.ResponseHeadersPolicyConfig;
  const calls = {
    CreateResponseHeadersPolicy: () =>
      denied.createResponseHeadersPolicy({
        ResponseHeadersPolicyConfig: config(),
      }),
    GetResponseHeadersPolicy: () => denied.getResponseHeadersPolicy({ Id }),
    GetResponseHeadersPolicyConfig: () =>
      denied.getResponseHeadersPolicyConfig({
        Id,
      }),
    UpdateResponseHeadersPolicy: () =>
      denied.updateResponseHeadersPolicy({
        Id,
        IfMatch: created.ETag,
        ResponseHeadersPolicyConfig: { ...sent, Comment: "changed" },
      }),
    DeleteResponseHeadersPolicy: () =>
      denied.deleteResponseHeadersPolicy({
        Id,
        IfMatch: created.ETag,
      }),
    ListResponseHeadersPolicies: () => denied.listResponseHeadersPolicies({}),
  };
  for (const [call, send] of Object.entries(calls)) {
    const error = await failure(send());
    expectError(error, AwsPermissionError, accessDenied);
    expect(error.message).toContain(
      `is not authorized to perform: cloudfront:${call} on resource: arn:aws:cloudfront::`,
    );
    const resource =
      call.startsWith("Create") || call.startsWith("List")
        ? ":response-headers-policy/*"
        : `:response-headers-policy/${Id}`;
    expect(error.message).toContain(`${resource} because`);
  }
  expect(await readConfig(Id)).toEqual(sent);
});
