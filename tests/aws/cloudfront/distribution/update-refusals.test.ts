import { expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsPreconditionError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  cloudfront,
  distributions,
  failure,
  retryThrottled,
} from "./helpers.ts";

const create = distributions();

test("UpdateDistribution rejects changes to CallerReference, incompatible tenant settings and incomplete standard configurations", async () => {
  const {
    Distribution: { Id, DistributionConfig: config },
    ETag,
  } = await create();
  async function refused(
    DistributionConfig: unknown,
    code: string,
    message?: string,
  ) {
    const error = await failure(
      retryThrottled(() =>
        cloudfront.updateDistribution({
          Id,
          IfMatch: ETag,
          DistributionConfig: DistributionConfig as never,
        }),
      ),
    );
    expectError(
      error,
      code === "IllegalUpdate" ? AwsPreconditionError : AwsInvalidInputError,
      { code, status: 400, message },
    );
  }
  await refused(
    { ...config, CallerReference: "other" },
    "IllegalUpdate",
    "The caller reference cannot be modified.",
  );
  await refused(
    { ...config, ConnectionMode: "tenant-only" },
    "InvalidArgument",
    "You can't specify the IsIPV6Enabled field for a multi-tenant distribution.",
  );
  await refused(
    {
      ...config,
      TenantConfig: {
        ParameterDefinitions: [
          {
            Name: "p",
            Definition: {
              StringSchema: { Required: false, DefaultValue: "x" },
            },
          },
        ],
      },
    },
    "InvalidArgument",
    "The parameter TenantConfig cannot be set for a direct distribution.",
  );
  for (const [member, code] of Object.entries({
    Comment: "MalformedXML",
    Enabled: "MalformedXML",
    Origins: "MalformedXML",
    DefaultCacheBehavior: "MalformedXML",
    CallerReference: "MalformedXML",
    PriceClass: "IllegalUpdate",
    HttpVersion: "IllegalUpdate",
    Logging: "IllegalUpdate",
    Aliases: "IllegalUpdate",
    DefaultRootObject: "IllegalUpdate",
    WebACLId: "IllegalUpdate",
    CacheBehaviors: "IllegalUpdate",
    CustomErrorResponses: "IllegalUpdate",
    ViewerCertificate: "InvalidViewerCertificate",
    Restrictions: "InvalidGeoRestrictionParameter",
  })) {
    const request: Record<string, unknown> = { ...config };
    delete request[member];
    await refused(request, code);
  }
  const after = await cloudfront.getDistributionConfig({ Id });
  expect(after.ETag).toBe(ETag);
  expect(after.DistributionConfig).toEqual(config);
});
