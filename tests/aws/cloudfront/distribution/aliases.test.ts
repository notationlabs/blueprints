import { randomUUID } from "node:crypto";
import { ACM } from "@aws-sdk/client-acm";
import { STS } from "@aws-sdk/client-sts";
import { afterAll, beforeAll, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsNotFoundError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { credentials, name, region } from "../helpers.ts";
import {
  cloudfront,
  distributions,
  failure,
  retryThrottled,
} from "./helpers.ts";

const zone = process.env.CLOUDFLARE_TEST_ZONE_NAME!;
const alias = (label: string) => `${name(`cfa-${label}`)}.${zone}`;

const acm = new ACM({ region, credentials });
let accountId: string;
// A certificate that ACM never issues: nobody writes its validation record.
let pendingArn: string;

beforeAll(async () => {
  const identity = await new STS({ region, credentials }).getCallerIdentity({});
  accountId = identity.Account!;
  const requested = await acm.requestCertificate({
    DomainName: alias("pending"),
    ValidationMethod: "DNS",
  });
  pendingArn = requested.CertificateArn!;
});

afterAll(async () => {
  if (pendingArn) await acm.deleteCertificate({ CertificateArn: pendingArn });
});

const create = distributions();

async function refusedCreate(
  aliases: string[],
  ViewerCertificate: Record<string, unknown>,
) {
  return failure(
    create({
      Aliases: { Quantity: aliases.length, Items: aliases },
      ViewerCertificate: ViewerCertificate as never,
    }),
  );
}

test("CreateDistribution refuses Aliases with the CloudFront default certificate", async () => {
  const error = await refusedCreate([alias("default")], {
    CloudFrontDefaultCertificate: true,
  });
  expectError(error, AwsInvalidInputError, {
    code: "InvalidViewerCertificate",
    status: 400,
    message:
      "To add an alternate domain name (CNAME) to a CloudFront distribution, you must attach a trusted certificate that validates your authorization to use the domain name. For more details, see: https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/CNAMEs.html#alternate-domain-names-requirements",
  });
});

test("CreateDistribution refuses an ACM certificate ARN that doesn't exist", async () => {
  const arn = `arn:aws:acm:us-east-1:${accountId}:certificate/${randomUUID()}`;
  const error = await refusedCreate([alias("missing")], {
    ACMCertificateArn: arn,
    SSLSupportMethod: "sni-only",
  });
  expectError(error, AwsInvalidInputError, {
    code: "InvalidViewerCertificate",
    status: 400,
    message:
      "The specified SSL certificate doesn't exist, isn't in us-east-1 region, isn't valid, or doesn't include a valid certificate chain.",
  });
});

test("CreateDistribution refuses an ACM certificate ARN in a region other than us-east-1", async () => {
  const arn = `arn:aws:acm:us-west-2:${accountId}:certificate/${randomUUID()}`;
  const error = await refusedCreate([alias("region")], {
    ACMCertificateArn: arn,
    SSLSupportMethod: "sni-only",
  });
  expectError(error, AwsInvalidInputError, {
    code: "InvalidViewerCertificate",
    status: 400,
    message:
      "The specified SSL certificate doesn't exist, isn't in us-east-1 region, isn't valid, or doesn't include a valid certificate chain.",
  });
});

test("CreateDistribution refuses an ACM certificate that is pending validation", async () => {
  const error = await refusedCreate([alias("pending")], {
    ACMCertificateArn: pendingArn,
    SSLSupportMethod: "sni-only",
  });
  expectError(error, AwsInvalidInputError, {
    code: "InvalidViewerCertificate",
    status: 400,
    message:
      "The specified SSL certificate doesn't exist, isn't in us-east-1 region, isn't valid, or doesn't include a valid certificate chain.",
  });
});

test("ListConflictingAliases and AssociateAlias answer NoSuchDistribution for a malformed distribution ID", async () => {
  const listed = await failure(
    retryThrottled(() =>
      cloudfront.listConflictingAliases({
        DistributionId: "E00000000000AA",
        Alias: alias("nodist"),
      }),
    ),
  );
  expectError(listed, AwsNotFoundError, {
    code: "NoSuchDistribution",
    status: 404,
  });
  const associated = await failure(
    retryThrottled(() =>
      cloudfront.associateAlias({
        TargetDistributionId: "E00000000000AA",
        Alias: alias("nodist"),
      }),
    ),
  );
  expectError(associated, AwsNotFoundError, {
    code: "NoSuchDistribution",
    status: 404,
    message: "TargetDistributionId format is invalid",
  });
});

test(
  "ListConflictingAliases and AssociateAlias answer NoSuchDistribution for a well-formed ID that no distribution has, and refuse an alias that the distribution's default certificate doesn't cover",
  { timeout: 120_000 },
  async () => {
    const created = await retryThrottled(() =>
      create({ ViewerCertificate: { CloudFrontDefaultCertificate: true } }),
    );
    const Id = created.Distribution!.Id;
    // An ID of the same form as a real one, which no distribution has.
    const other = Id.slice(0, -1) + (Id.endsWith("A") ? "B" : "A");
    const listedOther = await failure(
      retryThrottled(() =>
        cloudfront.listConflictingAliases({
          DistributionId: other,
          Alias: alias("nodist"),
        }),
      ),
    );
    const associatedOther = await failure(
      retryThrottled(() =>
        cloudfront.associateAlias({
          TargetDistributionId: other,
          Alias: alias("nodist"),
        }),
      ),
    );
    const listed = await failure(
      retryThrottled(() =>
        cloudfront.listConflictingAliases({
          DistributionId: Id,
          Alias: alias("uncovered"),
        }),
      ),
    );
    const associated = await failure(
      retryThrottled(() =>
        cloudfront.associateAlias({
          TargetDistributionId: Id,
          Alias: alias("uncovered"),
        }),
      ),
    );
    for (const error of [listedOther, associatedOther]) {
      expectError(error, AwsNotFoundError, {
        code: "NoSuchDistribution",
        status: 404,
        message: "The specified distribution does not exist.",
      });
    }
    for (const error of [listed, associated]) {
      expectError(error, AwsInvalidInputError, {
        code: "InvalidArgument",
        status: 400,
        message:
          "To add an alternate domain name (CNAME) to a CloudFront distribution, you must attach a trusted certificate that validates your authorization to use the domain name. For more details, see: https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/CNAMEs.html#alternate-domain-names-requirements",
      });
    }
  },
);
