import { randomUUID } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import { ACM } from "@aws-sdk/client-acm";
import { STS } from "@aws-sdk/client-sts";
import { afterAll, beforeAll, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsNotFoundError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { credentials, name, region } from "../helpers.ts";
import { cloudfront, distributions, failure } from "./helpers.ts";

// These tests need no issued certificate. The Cloudflare token in .env can't
// write the test zone's DNS records, so no ACM certificate can be validated.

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

// Calls `call` until CloudFront doesn't answer Throttling: its rate limit is
// shared with other runs.
async function unthrottled<T>(call: () => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await call();
    } catch (error) {
      const code = (error as { code?: string }).code;
      if (code !== "Throttling" || attempt >= 5) throw error;
      await sleep(5_000 * (attempt + 1));
    }
  }
}

// Creates a distribution with `Aliases` and `ViewerCertificate`, which must
// fail, and returns the error. A distribution that is created anyway is
// deleted afterwards.
async function refusedCreate(
  aliases: string[],
  ViewerCertificate: Record<string, unknown>,
) {
  // CloudFront's rate limit is shared with other runs, so a throttled call is
  // retried.
  for (let attempt = 0; ; attempt++) {
    const error = await failure(
      create({
        Aliases: { Quantity: aliases.length, Items: aliases },
        ViewerCertificate: ViewerCertificate as never,
      }),
    );
    if (error.code !== "Throttling" || attempt >= 5) return error;
    await sleep(5_000 * (attempt + 1));
  }
}

test("CreateDistribution refuses Aliases with the CloudFront default certificate", async () => {
  const error = await refusedCreate([alias("default")], {
    CloudFrontDefaultCertificate: true,
  });
  console.log("default cert", error.code, error.status, error.message);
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
  console.log("missing cert", error.code, error.status, error.message);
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
  console.log("other region", error.code, error.status, error.message);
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
  console.log("pending cert", error.code, error.status, error.message);
  expectError(error, AwsInvalidInputError, {
    code: "InvalidViewerCertificate",
    status: 400,
    message:
      "The specified SSL certificate doesn't exist, isn't in us-east-1 region, isn't valid, or doesn't include a valid certificate chain.",
  });
});

test("ListConflictingAliases and AssociateAlias answer NoSuchDistribution for a malformed distribution ID", async () => {
  const listed = await failure(
    unthrottled(() =>
      cloudfront.listConflictingAliases({
        DistributionId: "E00000000000AA",
        Alias: alias("nodist"),
      }),
    ),
  );
  console.log("list nodist", listed.code, listed.status, listed.message);
  expectError(listed, AwsNotFoundError, {
    code: "NoSuchDistribution",
    status: 404,
  });
  const associated = await failure(
    unthrottled(() =>
      cloudfront.associateAlias({
        TargetDistributionId: "E00000000000AA",
        Alias: alias("nodist"),
      }),
    ),
  );
  console.log(
    "associate nodist",
    associated.code,
    associated.status,
    associated.message,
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
    const created = await unthrottled(() =>
      create({ ViewerCertificate: { CloudFrontDefaultCertificate: true } }),
    );
    const Id = created.Distribution!.Id;
    // An ID of the same form as a real one, which no distribution has.
    const other = Id.slice(0, -1) + (Id.endsWith("A") ? "B" : "A");
    const listedOther = await failure(
      unthrottled(() =>
        cloudfront.listConflictingAliases({
          DistributionId: other,
          Alias: alias("nodist"),
        }),
      ),
    );
    console.log(
      "list well-formed nodist",
      other,
      listedOther.code,
      listedOther.status,
      listedOther.message,
    );
    const associatedOther = await failure(
      unthrottled(() =>
        cloudfront.associateAlias({
          TargetDistributionId: other,
          Alias: alias("nodist"),
        }),
      ),
    );
    console.log(
      "associate well-formed nodist",
      associatedOther.code,
      associatedOther.status,
      associatedOther.message,
    );
    const listed = await failure(
      unthrottled(() =>
        cloudfront.listConflictingAliases({
          DistributionId: Id,
          Alias: alias("uncovered"),
        }),
      ),
    );
    console.log("list uncovered", listed.code, listed.status, listed.message);
    const associated = await failure(
      unthrottled(() =>
        cloudfront.associateAlias({
          TargetDistributionId: Id,
          Alias: alias("uncovered"),
        }),
      ),
    );
    console.log(
      "associate uncovered",
      associated.code,
      associated.status,
      associated.message,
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
