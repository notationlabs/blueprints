import {
  cloudfront,
  failure,
  minimalConfig,
  retryThrottled,
} from "./helpers.ts";
import { expect, test } from "vitest";
import {
  AwsNotFoundError,
  AwsPreconditionError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";

// A well-formed ID that no distribution has, and one that isn't well formed.
const MISSING = "EXXXXXXXXXXXX";
const MALFORMED = "nope";
const ETAG = "E2QWRUHAPOMQZL";

// CloudFront checks some top-level settings before looking up the ID.
const config = {
  ...minimalConfig(),
  Aliases: { Quantity: 0 },
  DefaultRootObject: "",
  OriginGroups: { Quantity: 0 },
  CacheBehaviors: { Quantity: 0 },
  CustomErrorResponses: { Quantity: 0 },
  Logging: { Enabled: false, IncludeCookies: false, Bucket: "", Prefix: "" },
  PriceClass: "PriceClass_All",
  ViewerCertificate: { CloudFrontDefaultCertificate: true },
  Restrictions: { GeoRestriction: { RestrictionType: "none", Quantity: 0 } },
  WebACLId: "",
  HttpVersion: "http2",
  IsIPV6Enabled: true,
};

function calls(Id: string) {
  return {
    GetDistribution: () => cloudfront.getDistribution({ Id }),
    GetDistributionConfig: () => cloudfront.getDistributionConfig({ Id }),
    UpdateDistribution: () =>
      cloudfront.updateDistribution({
        Id,
        IfMatch: ETAG,
        DistributionConfig: config as never,
      }),
    DeleteDistribution: () =>
      cloudfront.deleteDistribution({ Id, IfMatch: ETAG }),
  };
}

test("GetDistribution, GetDistributionConfig, UpdateDistribution and DeleteDistribution of a well-formed ID that doesn't exist answer NoSuchDistribution 404, 'The specified distribution does not exist.'", async () => {
  for (const [call, send] of Object.entries(calls(MISSING))) {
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
});

test("GetDistribution, GetDistributionConfig, UpdateDistribution and DeleteDistribution of an ID that isn't well formed answer NoSuchDistribution 404, 'Id format is invalid'", async () => {
  for (const id of [MALFORMED, "E0000000000000"]) {
    for (const [call, send] of Object.entries(calls(id))) {
      const error = await failure(retryThrottled(send));
      expectError(error, AwsNotFoundError, {
        kind: "not found",
        code: "NoSuchDistribution",
        status: 404,
      });
      expect(error.message, `${call} ${id}`).toBe("Id format is invalid");
    }
  }
});

test("UpdateDistribution of a missing ID without PriceClass answers IllegalUpdate 400 for some IDs and NoSuchDistribution 404 for others", async () => {
  const send = (Id: string) =>
    failure(
      retryThrottled(() =>
        cloudfront.updateDistribution({
          Id,
          IfMatch: ETAG,
          DistributionConfig: minimalConfig() as never,
        }),
      ),
    );
  const illegal = await send("E2QWRUHAPOMQZL");
  expectError(illegal, AwsPreconditionError, {
    kind: "refused",
    code: "IllegalUpdate",
    status: 400,
  });
  expect(illegal.message).toBe("Price class is missing for the resource");
  const missing = await send(MISSING);
  expectError(missing, AwsNotFoundError, {
    kind: "not found",
    code: "NoSuchDistribution",
    status: 404,
  });
});
