import { resolveCname } from "node:dns/promises";
import { setTimeout as sleep } from "node:timers/promises";
import { ACM } from "@aws-sdk/client-acm";
import { afterAll, expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { certificateFixture } from "../certificate.ts";
import { connectionGroups } from "../connection-group/helpers.ts";
import {
  cloudfront,
  credentials,
  deleteCertificate,
  domainName,
  failure,
  fixture,
  name,
  region,
  retrying,
} from "./helpers.ts";

let domain: string | undefined;
afterAll(async () => {
  if (!domain) return;
  const acm = new ACM({ region, credentials });
  let NextToken: string | undefined;
  do {
    const page = await acm.listCertificates({
      NextToken,
      Includes: {
        managedBy: "CLOUDFRONT",
        keyTypes: ["RSA_2048", "EC_prime256v1"],
      },
    });
    for (const certificate of page.CertificateSummaryList ?? []) {
      if (certificate.DomainName === domain && certificate.CertificateArn) {
        await deleteCertificate(certificate.CertificateArn);
      }
    }
    NextToken = page.NextToken;
  } while (NextToken);
});

const { cname } = certificateFixture();
const connectionGroup = connectionGroups();
const { distribution, tenant } = fixture();

const ownershipError = {
  kind: "invalid input",
  code: "InvalidArgument",
  status: 400,
  message:
    "The provided Domain Name is not valid. Could not verify Domain Name ownership. It may not be pointing to a valid CloudFront resource.",
} as const;

test(
  "CreateDistributionTenant refuses CloudFront-hosted validation until DNS points to its routing endpoint, then the managed certificate is issued",
  { tags: ["cost"] },
  async () => {
    const Domain = (domain = domainName("hosted-cert"));
    const { ConnectionGroup } = await connectionGroup("hosted-cert");
    const { Id: ConnectionGroupId, RoutingEndpoint } = ConnectionGroup;
    const DistributionId = await distribution();
    const input = {
      Name: name("hosted-cert"),
      DistributionId,
      ConnectionGroupId,
      Domains: [{ Domain }],
      ManagedCertificateRequest: { ValidationTokenHost: "cloudfront" as const },
      Enabled: true,
    };
    const create = () => tenant("hosted-cert", input);

    expectError(await failure(create()), AwsInvalidInputError, ownershipError);

    await cname(Domain, RoutingEndpoint);
    await expect
      .poll(() => resolveCname(Domain), { interval: 5_000, timeout: 120_000 })
      .toEqual([RoutingEndpoint]);

    for (let attempt = 0; ; attempt++) {
      try {
        const { DistributionTenant } = await create();
        expect(DistributionTenant).toMatchObject({
          DistributionId,
          ConnectionGroupId,
          Domains: [expect.objectContaining({ Domain })],
        });
        await expect
          .poll(
            async () => {
              const { ManagedCertificateDetails } = await retrying(() =>
                cloudfront.getManagedCertificateDetails({
                  Identifier: DistributionTenant.Id,
                }),
              );
              return {
                ValidationTokenHost:
                  ManagedCertificateDetails.ValidationTokenHost,
                CertificateStatus: ManagedCertificateDetails.CertificateStatus,
              };
            },
            { interval: 10_000, timeout: 300_000 },
          )
          .toEqual({
            ValidationTokenHost: "cloudfront",
            CertificateStatus: "issued",
          });
        return;
      } catch (error) {
        if (
          attempt >= 24 ||
          !(error instanceof AwsInvalidInputError) ||
          error.code !== ownershipError.code ||
          error.message !== ownershipError.message
        ) {
          throw error;
        }
        await sleep(5_000);
      }
    }
  },
);
