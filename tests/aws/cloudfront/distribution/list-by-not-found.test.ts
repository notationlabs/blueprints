import { expect, test } from "vitest";
import {
  AwsError,
  AwsInvalidInputError,
  AwsNotFoundError,
  AwsPermissionError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { sdk } from "../helpers.ts";
import { cloudfront, failure } from "./helpers.ts";
import { unthrottled } from "./throttle.ts";

// None of these calls needs a resource: each is sent an ID that no resource
// has, or one in the wrong format.

const MISSING_UUID = "00000000-0000-4000-8000-000000000000";
const OTHER_ACCOUNT = "000000000000";

async function accountId() {
  const { DistributionList } = await unthrottled(() =>
    sdk.listDistributions({ MaxItems: 1 }),
  );
  const arn = DistributionList?.Items?.[0]?.ARN;
  if (arn) return arn.split(":")[4]!;
  const { STS } = await import("@aws-sdk/client-sts");
  const { credentials, region } = await import("../helpers.ts");
  return (await new STS({ region, credentials }).getCallerIdentity({}))
    .Account!;
}

const refuse = <T>(call: () => Promise<T>) => failure(unthrottled(call));

test("ListDistributionsByCachePolicyId of a missing or malformed ID is NoSuchCachePolicy 404, and of a managed policy's ID is InvalidArgument 400", async () => {
  const notFound = {
    kind: "not found",
    code: "NoSuchCachePolicy",
    status: 404,
    message: "The specified cache policy does not exist.",
  };
  for (const CachePolicyId of [MISSING_UUID, "nope"]) {
    expectError(
      await refuse(() =>
        cloudfront.listDistributionsByCachePolicyId({ CachePolicyId }),
      ),
      AwsNotFoundError,
      notFound,
    );
  }
  // CachingOptimized
  expectError(
    await refuse(() =>
      cloudfront.listDistributionsByCachePolicyId({
        CachePolicyId: "658327ea-f89d-4fab-a63d-7e88639e58f6",
      }),
    ),
    AwsInvalidInputError,
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "CachePolicyId cannot be a managed policy id",
    },
  );
});

test("ListDistributionsByOriginRequestPolicyId of a missing or malformed ID is NoSuchOriginRequestPolicy 404, and of a managed policy's ID is InvalidArgument 400", async () => {
  const notFound = {
    kind: "not found",
    code: "NoSuchOriginRequestPolicy",
    status: 404,
    message: "The specified origin request policy does not exist.",
  };
  for (const OriginRequestPolicyId of [MISSING_UUID, "nope"]) {
    expectError(
      await refuse(() =>
        cloudfront.listDistributionsByOriginRequestPolicyId({
          OriginRequestPolicyId,
        }),
      ),
      AwsNotFoundError,
      notFound,
    );
  }
  // AllViewerExceptHostHeader
  expectError(
    await refuse(() =>
      cloudfront.listDistributionsByOriginRequestPolicyId({
        OriginRequestPolicyId: "b689b0a8-53d0-40ab-baf2-68738e2966ac",
      }),
    ),
    AwsInvalidInputError,
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "OriginRequestPolicyId cannot be a managed policy id",
    },
  );
});

test("ListDistributionsByResponseHeadersPolicyId of a missing or malformed ID is NoSuchResponseHeadersPolicy 404, and of a managed policy's ID is InvalidArgument 400", async () => {
  const notFound = {
    kind: "not found",
    code: "NoSuchResponseHeadersPolicy",
    status: 404,
    message: "The specified response headers policy does not exist.",
  };
  for (const ResponseHeadersPolicyId of [MISSING_UUID, "nope"]) {
    expectError(
      await refuse(() =>
        cloudfront.listDistributionsByResponseHeadersPolicyId({
          ResponseHeadersPolicyId,
        }),
      ),
      AwsNotFoundError,
      notFound,
    );
  }
  // SimpleCORS
  expectError(
    await refuse(() =>
      cloudfront.listDistributionsByResponseHeadersPolicyId({
        ResponseHeadersPolicyId: "60669652-455b-4ae9-85a4-c4c02393f86c",
      }),
    ),
    AwsInvalidInputError,
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "ResponseHeadersPolicyId cannot be a managed policy id",
    },
  );
});

test("ListDistributionsByKeyGroup of a missing or malformed ID is NoSuchResource 404 'The specified key group does not exist.'", async () => {
  for (const KeyGroupId of [MISSING_UUID, "nope"]) {
    expectError(
      await refuse(() =>
        cloudfront.listDistributionsByKeyGroup({ KeyGroupId }),
      ),
      AwsNotFoundError,
      {
        kind: "not found",
        code: "NoSuchResource",
        status: 404,
        message: "The specified key group does not exist.",
      },
    );
  }
});

test("ListDistributionsByVpcOriginId of a missing ID is EntityNotFound 404, and of a malformed ID is InvalidArgument 400 'VpcOriginId format is invalid'", async () => {
  expectError(
    await refuse(() =>
      cloudfront.listDistributionsByVpcOriginId({
        VpcOriginId: "vo_AAAAAAAAAAAAAAAAAAAAAA",
      }),
    ),
    AwsNotFoundError,
    {
      kind: "not found",
      code: "EntityNotFound",
      status: 404,
      message: "The specified vpc origin does not exist",
    },
  );
  for (const VpcOriginId of ["nope", "vo_A"]) {
    expectError(
      await refuse(() =>
        cloudfront.listDistributionsByVpcOriginId({ VpcOriginId }),
      ),
      AwsInvalidInputError,
      {
        kind: "invalid input",
        code: "InvalidArgument",
        status: 400,
        message: "VpcOriginId format is invalid",
      },
    );
  }
});

test("ListDistributionsByAnycastIpListId of a missing ID is EntityNotFound 404, and of a malformed ID is InvalidArgument 400 'AnycastIpListId format is invalid'", async () => {
  expectError(
    await refuse(() =>
      cloudfront.listDistributionsByAnycastIpListId({
        AnycastIpListId: "aip_AAAAAAAAAAAAAAAAAAAAAA",
      }),
    ),
    AwsNotFoundError,
    {
      kind: "not found",
      code: "EntityNotFound",
      status: 404,
      message: "The specified Anycast IP list does not exist",
    },
  );
  for (const AnycastIpListId of ["nope", "aip_A"]) {
    expectError(
      await refuse(() =>
        cloudfront.listDistributionsByAnycastIpListId({ AnycastIpListId }),
      ),
      AwsInvalidInputError,
      {
        kind: "invalid input",
        code: "InvalidArgument",
        status: 400,
        message: "AnycastIpListId format is invalid",
      },
    );
  }
});

test("ListDistributionsByTrustStore of a missing or malformed identifier is EntityNotFound 404 'The specified trust store does not exist.'", async () => {
  for (const TrustStoreIdentifier of ["ts_AAAAAAAAAAAAAAAAAAAAAA", "nope"]) {
    expectError(
      await refuse(() =>
        cloudfront.listDistributionsByTrustStore({ TrustStoreIdentifier }),
      ),
      AwsNotFoundError,
      {
        kind: "not found",
        code: "EntityNotFound",
        status: 404,
        message: "The specified trust store does not exist.",
      },
    );
  }
});

test("ListDistributionsByConnectionFunction of a missing or malformed identifier is EntityNotFound 404 'The specified connection function does not exist.'", async () => {
  for (const ConnectionFunctionIdentifier of [
    "cf_AAAAAAAAAAAAAAAAAAAAAAAAAAA",
    "nope",
  ]) {
    expectError(
      await refuse(() =>
        cloudfront.listDistributionsByConnectionFunction({
          ConnectionFunctionIdentifier,
        }),
      ),
      AwsNotFoundError,
      {
        kind: "not found",
        code: "EntityNotFound",
        status: 404,
        message: "The specified connection function does not exist.",
      },
    );
  }
});

test("ListDistributionsByRealtimeLogConfig of a missing name or ARN is InvalidArgument 400 'The specified real-time log configuration does not exist.', not a not-found error", async () => {
  const account = await accountId();
  const arn = `arn:aws:cloudfront::${account}:realtime-log-config/bp-missing-rlc`;
  for (const input of [
    { RealtimeLogConfigName: "bp-missing-rlc" },
    { RealtimeLogConfigArn: arn },
    { RealtimeLogConfigName: "bp-missing-rlc", RealtimeLogConfigArn: arn },
  ]) {
    expectError(
      await refuse(() =>
        cloudfront.listDistributionsByRealtimeLogConfig(input),
      ),
      AwsInvalidInputError,
      {
        kind: "invalid input",
        code: "InvalidArgument",
        status: 400,
        message: "The specified real-time log configuration does not exist.",
      },
    );
  }
});

test("ListDistributionsByRealtimeLogConfig of a malformed ARN, or of neither a name nor an ARN, is InvalidArgument 400", async () => {
  expectError(
    await refuse(() =>
      cloudfront.listDistributionsByRealtimeLogConfig({
        RealtimeLogConfigArn: "nope",
      }),
    ),
    AwsInvalidInputError,
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "ARNs must start with 'arn:': nope",
    },
  );
  expectError(
    await refuse(() => cloudfront.listDistributionsByRealtimeLogConfig({})),
    AwsInvalidInputError,
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "Name or ARN must be provided.",
    },
  );
});

test("ListDistributionsByWebACLId of a missing WAFv2 ARN, a missing WAF Classic ID or a malformed ID answers an empty list", async () => {
  for (const WebACLId of [
    `arn:aws:wafv2:us-east-1:${OTHER_ACCOUNT}:global/webacl/bp-missing/${MISSING_UUID}`,
    MISSING_UUID,
    "nope",
  ]) {
    const { DistributionList } = await unthrottled(() =>
      cloudfront.listDistributionsByWebACLId({ WebACLId }),
    );
    expect(DistributionList).toEqual({
      Marker: "",
      MaxItems: 100,
      IsTruncated: false,
      Quantity: 0,
    });
  }
});

test("ListDistributionsByWebACLId of an empty ID is InvalidAction 404 'UnknownError', which no entry describes", async () => {
  const error = await refuse(() =>
    cloudfront.listDistributionsByWebACLId({ WebACLId: "" }),
  );
  console.log(
    "empty web ACL",
    error.constructor.name,
    error.code,
    error.status,
    error.message,
  );
  expect(error.constructor).toBe(AwsError);
  expect(error).toMatchObject({ code: "InvalidAction", status: 404 });
});

test("ListDistributionsByConnectionMode of a value outside the enum is MalformedXML 400, which no entry describes", async () => {
  const error = await refuse(() =>
    cloudfront.listDistributionsByConnectionMode({
      ConnectionMode: "bogus" as never,
    }),
  );
  expect(error.constructor).toBe(AwsError);
  expect(error).toMatchObject({ code: "MalformedXML", status: 400 });
  expect(error.message).toBe(
    "1 validation error detected: Value 'bogus' at 'connectionMode' failed to satisfy constraint: Member must satisfy enum value set: [direct, tenant-only]",
  );
});

test("ListDistributionsByConnectionMode with a Marker that isn't a distribution ID is InvalidArgument 400 'Marker must be a valid distribution Id'", async () => {
  expectError(
    await refuse(() =>
      cloudfront.listDistributionsByConnectionMode({
        ConnectionMode: "direct",
        MaxItems: 1,
        Marker: "nope",
      }),
    ),
    AwsInvalidInputError,
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "Marker must be a valid distribution Id",
    },
  );
});

test("ListDistributionsByOwnedResource of a missing VPC origin's ARN in the account is EntityNotFound 404", async () => {
  const account = await accountId();
  expectError(
    await refuse(() =>
      cloudfront.listDistributionsByOwnedResource({
        ResourceArn: `arn:aws:cloudfront::${account}:vpcorigin/vo_AAAAAAAAAAAAAAAAAAAAAA`,
      }),
    ),
    AwsNotFoundError,
    {
      kind: "not found",
      code: "EntityNotFound",
      status: 404,
      message:
        "The specified resource doesn't exist. Update your request and try again.",
    },
  );
});

test("ListDistributionsByOwnedResource of an ARN in another account is AccessDenied 403 'Access Denied.'", async () => {
  for (const ResourceArn of [
    `arn:aws:cloudfront::${OTHER_ACCOUNT}:vpcorigin/vo_AAAAAAAAAAAAAAAAAAAAAA`,
    `arn:aws:cloudfront::${OTHER_ACCOUNT}:distribution/E000000000000`,
  ]) {
    expectError(
      await refuse(() =>
        cloudfront.listDistributionsByOwnedResource({ ResourceArn }),
      ),
      AwsPermissionError,
      {
        kind: "permission",
        code: "AccessDenied",
        status: 403,
        message: "Access Denied.",
      },
    );
  }
});

test("ListDistributionsByOwnedResource refuses the ARN of a CloudFront resource type other than a VPC origin with InvalidArgument 'Invalid parameter received. Resource Type'", async () => {
  const account = await accountId();
  for (const ResourceArn of [
    `arn:aws:cloudfront::${account}:distribution/E000000000000`,
    `arn:aws:cloudfront::${account}:cache-policy/4135ea2d-6df8-44a3-9df3-4b5a84be39ad`,
    `arn:aws:cloudfront::${account}:anycast-ip-list/aip_AAAAAAAAAAAAAAAAAAAAAA`,
  ]) {
    expectError(
      await refuse(() =>
        cloudfront.listDistributionsByOwnedResource({ ResourceArn }),
      ),
      AwsInvalidInputError,
      {
        kind: "invalid input",
        code: "InvalidArgument",
        status: 400,
        message: "Invalid parameter received. Resource Type",
      },
    );
  }
});

test("ListDistributionsByOwnedResource refuses a malformed ARN, an unknown resource type and another service's ARN with InvalidArgument 400 'Resource has invalid syntax: ...'", async () => {
  const account = await accountId();
  const cases = [
    ["nope", "Resource has invalid syntax: ARNs must start with 'arn:': nope"],
    [
      `arn:aws:cloudfront::${account}:bogus/x`,
      `Resource has invalid syntax: invalid resource type: arn:aws:cloudfront::${account}:bogus/x`,
    ],
    [
      "arn:aws:s3:::bp-missing-bucket",
      "Resource has invalid syntax: Invalid vendor (received: s3, expected: cloudfront): arn:aws:s3:::bp-missing-bucket",
    ],
  ] as const;
  for (const [ResourceArn, message] of cases) {
    expectError(
      await refuse(() =>
        cloudfront.listDistributionsByOwnedResource({ ResourceArn }),
      ),
      AwsInvalidInputError,
      { kind: "invalid input", code: "InvalidArgument", status: 400, message },
    );
  }
});
