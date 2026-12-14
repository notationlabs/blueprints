import { STS } from "@aws-sdk/client-sts";
import { beforeAll, expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsNotFoundError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { credentials, region } from "../helpers.ts";
import { refusals, withBehavior, withOrigin } from "./create-refusals.ts";
import { minimalConfig } from "./helpers.ts";

const refuse = refusals();

// IDs in the form that CloudFront gives policies and other resources, which
// name nothing in the account.
const MISSING_POLICY_ID = "00000000-0000-0000-0000-000000000000";
const MISSING_ID = "E0000000000000";

let accountId: string;
beforeAll(async () => {
  const identity = await new STS({ region, credentials }).getCallerIdentity({});
  accountId = identity.Account!;
});

test("a TargetOriginId that names no origin answers NoSuchOrigin 404", async () => {
  const error = await refuse(withBehavior({ TargetOriginId: "nope" }));

  expectError(error, AwsNotFoundError, { code: "NoSuchOrigin", status: 404 });
  expect(error.message).toBe(
    "One or more of your cache behavior target origins or origin groups do not exist.",
  );
});

test("a CachePolicyId that doesn't exist answers NoSuchCachePolicy 404", async () => {
  const error = await refuse(
    withBehavior({ CachePolicyId: MISSING_POLICY_ID }),
  );

  expectError(error, AwsNotFoundError, {
    code: "NoSuchCachePolicy",
    status: 404,
  });
  expect(error.message).toBe("The specified cache policy does not exist.");
});

test("an OriginRequestPolicyId that doesn't exist answers NoSuchOriginRequestPolicy 404", async () => {
  const error = await refuse(
    withBehavior({ OriginRequestPolicyId: MISSING_POLICY_ID }),
  );

  expectError(error, AwsNotFoundError, {
    code: "NoSuchOriginRequestPolicy",
    status: 404,
  });
  expect(error.message).toBe(
    "The specified origin request policy does not exist.",
  );
});

test("a ResponseHeadersPolicyId that doesn't exist answers NoSuchResponseHeadersPolicy 404", async () => {
  const error = await refuse(
    withBehavior({ ResponseHeadersPolicyId: MISSING_POLICY_ID }),
  );

  expectError(error, AwsNotFoundError, {
    code: "NoSuchResponseHeadersPolicy",
    status: 404,
  });
  expect(error.message).toBe(
    "The specified response headers policy does not exist.",
  );
});

test("an OriginAccessControlId that doesn't exist answers InvalidOriginAccessControl 400", async () => {
  const error = await refuse(withOrigin({ OriginAccessControlId: MISSING_ID }));

  expectError(error, AwsInvalidInputError, {
    code: "InvalidOriginAccessControl",
    status: 400,
  });
  expect(error.message).toBe(
    "The specified origin access control does not exist or is not valid.",
  );
});

test("a FieldLevelEncryptionId that doesn't exist answers NoSuchFieldLevelEncryptionConfig 404", async () => {
  const error = await refuse(
    withBehavior({ FieldLevelEncryptionId: MISSING_ID }),
  );

  expectError(error, AwsNotFoundError, {
    code: "NoSuchFieldLevelEncryptionConfig",
    status: 404,
  });
  expect(error.message).toBe(
    "The specified field level encryption config does not exist.",
  );
});

test("a RealtimeLogConfigArn that doesn't exist answers InvalidArgument 400, not NoSuchRealtimeLogConfig", async () => {
  const error = await refuse(
    withBehavior({
      RealtimeLogConfigArn: `arn:aws:cloudfront::${accountId}:realtime-log-config/bp-missing`,
    }),
  );

  expectError(error, AwsInvalidInputError, {
    code: "InvalidArgument",
    status: 400,
  });
  expect(error.message).toBe(
    "The parameter RealtimeLogConfigArn is invalid or does not exist.",
  );
});

test("a key group in TrustedKeyGroups that doesn't exist answers TrustedKeyGroupDoesNotExist 400", async () => {
  const error = await refuse(
    withBehavior({
      TrustedKeyGroups: {
        Enabled: true,
        Quantity: 1,
        Items: [MISSING_POLICY_ID],
      },
    }),
  );

  expectError(error, AwsNotFoundError, {
    code: "TrustedKeyGroupDoesNotExist",
    status: 400,
  });
  expect(error.message).toBe(
    "One or more of your trusted keygroups do not exist.",
  );
});

test("any ContinuousDeploymentPolicyId answers InvalidArgument 400, because CreateDistribution doesn't take one", async () => {
  const error = await refuse({
    ...minimalConfig(),
    ContinuousDeploymentPolicyId: MISSING_POLICY_ID,
  });

  expectError(error, AwsInvalidInputError, {
    code: "InvalidArgument",
    status: 400,
  });
  expect(error.message).toBe(
    "Continuous deployment policy is not supported during distribution creation.",
  );
});
