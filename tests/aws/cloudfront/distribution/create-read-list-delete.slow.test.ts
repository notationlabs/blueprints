import {
  cloudfront,
  distributions,
  failure,
  minimalConfig,
  retryThrottled,
  type DistributionConfig,
  waitDeployed,
  withoutMetadata,
} from "./helpers.ts";
import { expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsNotFoundError,
  AwsPreconditionError,
  AwsAlreadyExistsError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";

// The tests run in order and share one distribution, created with only the
// required members, because each distribution takes minutes to deploy and
// delete.

const create = distributions();
const config = minimalConfig();
let Id: string;
let ETag: string;
let created: Awaited<ReturnType<typeof cloudfront.createDistribution>>;

/** The configuration that every read answers for `config`. */
function withDefaults(sent: DistributionConfig) {
  const [origin] = sent.Origins.Items;
  return {
    CallerReference: sent.CallerReference,
    Origins: {
      Quantity: 1,
      Items: [
        {
          Id: origin.Id,
          DomainName: origin.DomainName,
          OriginPath: "",
          CustomHeaders: { Quantity: 0 },
          CustomOriginConfig: {
            ...origin.CustomOriginConfig,
            OriginSslProtocols: {
              Quantity: 3,
              Items: ["TLSv1", "TLSv1.1", "TLSv1.2"],
            },
            OriginReadTimeout: 30,
            OriginKeepaliveTimeout: 5,
          },
          ConnectionAttempts: 3,
          ConnectionTimeout: 10,
          OriginShield: { Enabled: false },
          OriginAccessControlId: "",
        },
      ],
    },
    DefaultCacheBehavior: {
      ...sent.DefaultCacheBehavior,
      TrustedSigners: { Enabled: false, Quantity: 0 },
      TrustedKeyGroups: { Enabled: false, Quantity: 0 },
      AllowedMethods: {
        Quantity: 2,
        Items: ["HEAD", "GET"],
        CachedMethods: { Quantity: 2, Items: ["HEAD", "GET"] },
      },
      SmoothStreaming: false,
      Compress: false,
      LambdaFunctionAssociations: { Quantity: 0 },
      FunctionAssociations: { Quantity: 0 },
      FieldLevelEncryptionId: "",
      GrpcConfig: { Enabled: false },
    },
    Comment: sent.Comment,
    Enabled: false,
    Aliases: { Quantity: 0 },
    DefaultRootObject: "",
    OriginGroups: { Quantity: 0 },
    CacheBehaviors: { Quantity: 0 },
    CustomErrorResponses: { Quantity: 0 },
    Logging: { Enabled: false, IncludeCookies: false, Bucket: "", Prefix: "" },
    PriceClass: "PriceClass_All",
    ViewerCertificate: {
      CloudFrontDefaultCertificate: true,
      SSLSupportMethod: "vip",
      MinimumProtocolVersion: "TLSv1",
      CertificateSource: "cloudfront",
    },
    Restrictions: { GeoRestriction: { RestrictionType: "none", Quantity: 0 } },
    WebACLId: "",
    HttpVersion: "http2",
    IsIPV6Enabled: true,
    ContinuousDeploymentPolicyId: "",
    Staging: false,
  };
}

// The optional members that no read of the configuration answers.
const LEFT_OUT = [
  "AnycastIpListId",
  "TenantConfig",
  "ConnectionMode",
  "ViewerMtlsConfig",
  "ConnectionFunctionAssociation",
  "CacheTagConfig",
];
const LEFT_OUT_OF_ORIGIN = [
  "S3OriginConfig",
  "VpcOriginConfig",
  "ResponseCompletionTimeout",
];
const LEFT_OUT_OF_CUSTOM_ORIGIN = [
  "IpAddressType",
  "OriginMtlsConfig",
  "OriginHttpVersion",
];
const LEFT_OUT_OF_CACHE_BEHAVIOR = [
  "RealtimeLogConfigArn",
  "OriginRequestPolicyId",
  "ResponseHeadersPolicyId",
  "ForwardedValues",
  "MinTTL",
  "DefaultTTL",
  "MaxTTL",
];

function expectLeftOutOf(read: DistributionConfig) {
  for (const key of LEFT_OUT) expect(read).not.toHaveProperty(key);
  const origin = read.Origins.Items[0];
  for (const key of LEFT_OUT_OF_ORIGIN) expect(origin).not.toHaveProperty(key);
  for (const key of LEFT_OUT_OF_CUSTOM_ORIGIN) {
    expect(origin.CustomOriginConfig).not.toHaveProperty(key);
  }
  for (const key of LEFT_OUT_OF_CACHE_BEHAVIOR) {
    expect(read.DefaultCacheBehavior).not.toHaveProperty(key);
  }
}

/** Finds a distribution's summary in every page of ListDistributions. */
async function listed(DistributionId: string) {
  let Marker: string | undefined;
  do {
    const { DistributionList } = await retryThrottled(() =>
      cloudfront.listDistributions({ Marker }),
    );
    const found = DistributionList!.Items?.find(
      (item) => item.Id === DistributionId,
    );
    if (found) return found;
    Marker = DistributionList!.NextMarker;
  } while (Marker);
  return undefined;
}

/** The IDs of every distribution whose Comment starts with `prefix`. */
async function withComment(prefix: string) {
  const ids: string[] = [];
  let Marker: string | undefined;
  do {
    const { DistributionList } = await retryThrottled(() =>
      cloudfront.listDistributions({ Marker }),
    );
    for (const item of DistributionList!.Items ?? []) {
      if (item.Comment?.startsWith(prefix)) ids.push(item.Id!);
    }
    Marker = DistributionList!.NextMarker;
  } while (Marker);
  return ids;
}

test("CreateDistribution with only the required members answers 201, an InProgress distribution with every optional member's default, an ETag and a Location", async () => {
  created = await create(config);
  Id = created.Distribution!.Id;
  ETag = created.ETag!;
  expect(created).toMatchObject({ $metadata: { httpStatusCode: 201 } });
  expect(Id).toMatch(/^E[A-Z0-9]+$/);
  expect(ETag).toMatch(/^E[A-Z0-9]+$/);
  expect(withoutMetadata(created)).toEqual({
    Distribution: {
      Id,
      ARN: expect.stringMatching(
        new RegExp(`^arn:aws:cloudfront::\\d{12}:distribution/${Id}$`),
      ),
      Status: "InProgress",
      LastModifiedTime: expect.any(Date),
      InProgressInvalidationBatches: 0,
      DomainName: expect.stringMatching(/^d[a-z0-9]+\.cloudfront\.net$/),
      DistributionConfig: withDefaults(config),
      ActiveTrustedSigners: { Enabled: false, Quantity: 0 },
      ActiveTrustedKeyGroups: { Enabled: false, Quantity: 0 },
    },
    ETag,
    Location: `https://cloudfront.amazonaws.com/2020-05-31/distribution/${Id}`,
  });
  expect(created.Distribution).not.toHaveProperty("AliasICPRecordals");
  expectLeftOutOf(created.Distribution!.DistributionConfig);
});

test("GetDistribution and GetDistributionConfig read the new distribution at once, with the same configuration and ETag as CreateDistribution answered", async () => {
  const got = await retryThrottled(() => cloudfront.getDistribution({ Id }));
  expect(withoutMetadata(got)).toEqual({
    Distribution: created.Distribution,
    ETag,
  });
  const read = await retryThrottled(() =>
    cloudfront.getDistributionConfig({ Id }),
  );
  expect(withoutMetadata(read)).toEqual({
    DistributionConfig: withDefaults(config),
    ETag,
  });
  expectLeftOutOf(read.DistributionConfig!);
});

test("ListDistributions finds the new distribution at once; its summary has HttpVersion HTTP2, an ETag and ConnectionMode direct, and leaves out CallerReference, DefaultRootObject, Logging and ContinuousDeploymentPolicyId", async () => {
  const summary = await listed(Id);
  const {
    CallerReference,
    DefaultRootObject,
    Logging,
    ContinuousDeploymentPolicyId,
    HttpVersion,
    ...rest
  } = withDefaults(config);
  expect(summary).toEqual({
    Id,
    ARN: created.Distribution!.ARN,
    Status: "InProgress",
    LastModifiedTime: created.Distribution!.LastModifiedTime,
    DomainName: created.Distribution!.DomainName,
    ...rest,
    HttpVersion: "HTTP2",
    ETag,
    ConnectionMode: "direct",
  });
  for (const key of [
    "CallerReference",
    "DefaultRootObject",
    "Logging",
    "ContinuousDeploymentPolicyId",
    "InProgressInvalidationBatches",
    "ActiveTrustedSigners",
    "ActiveTrustedKeyGroups",
    "AliasICPRecordals",
  ]) {
    expect(summary).not.toHaveProperty(key);
  }
});

test("ListDistributions with MaxItems 1 answers one distribution a page, with NextMarker the page's last ID, and Marker reads the next page", async () => {
  const seen: string[] = [];
  let Marker: string | undefined;
  for (;;) {
    const { DistributionList } = await retryThrottled(() =>
      cloudfront.listDistributions({ Marker, MaxItems: 1 }),
    );
    const { Items, ...page } = DistributionList!;
    expect(Items).toHaveLength(1);
    const id = Items![0].Id!;
    seen.push(id);
    if (!page.IsTruncated) {
      expect(page).toEqual({
        Marker: Marker ?? "",
        MaxItems: 1,
        IsTruncated: false,
        Quantity: 1,
      });
      break;
    }
    expect(page).toEqual({
      Marker: Marker ?? "",
      MaxItems: 1,
      IsTruncated: true,
      Quantity: 1,
      NextMarker: id,
    });
    Marker = page.NextMarker;
  }
  expect(seen).toContain(Id);
  expect(new Set(seen).size).toBe(seen.length);
});

test("ListDistributions with MaxItems 0 answers no distributions and IsTruncated true, without a NextMarker", async () => {
  const { DistributionList } = await retryThrottled(() =>
    cloudfront.listDistributions({ MaxItems: 0 }),
  );
  expect(DistributionList).toEqual({
    Marker: "",
    MaxItems: 0,
    IsTruncated: true,
    Quantity: 0,
  });
});

test("ListDistributions with a Marker that isn't a distribution ID answers InvalidArgument 400", async () => {
  const error = await failure(
    retryThrottled(() =>
      cloudfront.listDistributions({ Marker: "nonsense", MaxItems: 1 }),
    ),
  );
  expectError(error, AwsInvalidInputError, {
    kind: "invalid input",
    code: "InvalidArgument",
    status: 400,
  });
  expect(error.message).toBe("Marker must be a valid Distribution Id");
});

test("a second CreateDistribution with the same CallerReference and the same config answers the existing distribution and creates no other", async () => {
  const again = await retryThrottled(() =>
    cloudfront.createDistribution({ DistributionConfig: config }),
  );
  if (again.Distribution!.Id !== Id) create.track(again.Distribution!.Id);
  expect(again).toMatchObject({ $metadata: { httpStatusCode: 201 } });
  expect(withoutMetadata(again)).toEqual(withoutMetadata(created));
  expect(await withComment(config.Comment!)).toEqual([Id]);
});

test("CreateDistribution with the same CallerReference and a different config answers DistributionAlreadyExists 409 naming the existing distribution, and creates none", async () => {
  const error = await failure(
    retryThrottled(async () => {
      const answer = await cloudfront.createDistribution({
        DistributionConfig: { ...config, Comment: `${config.Comment}-other` },
      });
      create.track(answer.Distribution!.Id);
      return answer;
    }),
  );
  expectError(error, AwsAlreadyExistsError, {
    kind: "already exists",
    code: "DistributionAlreadyExists",
    status: 409,
  });
  expect(error.message).toBe(
    `The caller reference that you are using to create a distribution is associated with another distribution. Already exists: ${Id}`,
  );
  expect(await withComment(config.Comment!)).toEqual([Id]);
});

test(
  "the new distribution becomes Deployed in minutes, with the same ETag and LastModifiedTime",
  { timeout: 1_800_000 },
  async () => {
    const start = Date.now();
    const answer = await waitDeployed(Id);
    const ms = Date.now() - start;
    console.log(`Deployed ${ms / 1000}s after the first poll`);
    expect(ms).toBeLessThan(600_000);
    expect(answer.ETag).toBe(ETag);
    expect(answer.Distribution!.LastModifiedTime).toEqual(
      created.Distribution!.LastModifiedTime,
    );
    expect(answer.Distribution!.Status).toBe("Deployed");
  },
);

test("DeleteDistribution without IfMatch answers InvalidIfMatchVersion 400", async () => {
  const error = await failure(
    retryThrottled(() => cloudfront.deleteDistribution({ Id } as never)),
  );
  expectError(error, AwsInvalidInputError, {
    kind: "invalid input",
    code: "InvalidIfMatchVersion",
    status: 400,
  });
  expect(error.message).toBe(
    "The If-Match version is missing or not valid for the resource.",
  );
});

test(
  "DeleteDistribution with an ETag from before an UpdateDistribution answers PreconditionFailed 412",
  { timeout: 1_800_000 },
  async () => {
    const read = await retryThrottled(() =>
      cloudfront.getDistributionConfig({ Id }),
    );
    const updated = await retryThrottled(() =>
      cloudfront.updateDistribution({
        Id,
        IfMatch: read.ETag!,
        DistributionConfig: {
          ...read.DistributionConfig!,
          Comment: `${config.Comment}-updated`,
        },
      }),
    );
    expect(updated.ETag).not.toBe(ETag);
    ETag = updated.ETag!;
    await waitDeployed(Id);
    const error = await failure(
      retryThrottled(() =>
        cloudfront.deleteDistribution({ Id, IfMatch: read.ETag! }),
      ),
    );
    expectError(error, AwsPreconditionError, {
      kind: "refused",
      code: "PreconditionFailed",
      status: 412,
    });
    expect(error.message).toBe(
      "The request failed because it didn't meet the preconditions in one or more request-header fields.",
    );
  },
);

test("DeleteDistribution of a disabled, Deployed distribution with its ETag answers 204 with no body, and every read answers NoSuchDistribution 404 at once", async () => {
  const deleted = await retryThrottled(() =>
    cloudfront.deleteDistribution({ Id, IfMatch: ETag }),
  );
  expect(deleted).toMatchObject({ $metadata: { httpStatusCode: 204 } });
  expect(withoutMetadata(deleted)).toEqual({});

  const calls = {
    GetDistribution: () => cloudfront.getDistribution({ Id }),
    GetDistributionConfig: () => cloudfront.getDistributionConfig({ Id }),
    UpdateDistribution: () =>
      cloudfront.updateDistribution({
        Id,
        IfMatch: ETag,
        DistributionConfig: created.Distribution.DistributionConfig,
      }),
    DeleteDistribution: () =>
      cloudfront.deleteDistribution({ Id, IfMatch: ETag }),
  };
  for (const [call, send] of Object.entries(calls)) {
    const error = await failure(retryThrottled(send));
    expectError(error, AwsNotFoundError, {
      kind: "not found",
      code: "NoSuchDistribution",
      status: 404,
    });
    expect(error.message, call).toBe(
      "The specified distribution does not exist.",
    );
  }
  expect(await listed(Id)).toBeUndefined();
});

test("CreateDistribution with the CallerReference of a deleted distribution creates a new distribution", async () => {
  const reused = await create(config);
  expect(reused).toMatchObject({ $metadata: { httpStatusCode: 201 } });
  expect(reused.Distribution!.Id).not.toBe(Id);
  expect(reused.Distribution!.DistributionConfig!.CallerReference).toBe(
    config.CallerReference,
  );
});
