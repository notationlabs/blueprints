import { setTimeout as sleep } from "node:timers/promises";
import { ACM } from "@aws-sdk/client-acm";
import { beforeAll, expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsNotFoundError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  cloudfront,
  credentials,
  domainName,
  failure,
  fixture,
  region,
  retrying,
  withoutMetadata,
} from "./helpers.ts";

const acm = new ACM({ region, credentials });
const { distribution, tenant, trackCertificate } = fixture();
let DistributionId: string;

beforeAll(async () => {
  DistributionId = await distribution();
});

const tenantNotFound = {
  kind: "not found",
  code: "EntityNotFound",
  status: 404,
  message: "The specified distribution tenant doesn't exist.",
};

const invalid = (message: string) => ({
  kind: "invalid input",
  code: "InvalidArgument",
  status: 400,
  message,
});

test(
  "GetManagedCertificateDetails reads the certificate that CloudFront requested for a tenant's domains, by the tenant's Id, Name or Arn: its ARN, the status pending-validation, the ValidationTokenHost self-hosted and, for each domain, the URL that serves the validation token and the URL to redirect it to, and ACM has the certificate, managed by CloudFront",
  { tags: ["cost"] },
  async () => {
    const domains = [domainName("cert-a"), domainName("cert-b")].sort();
    const created = await tenant("cert", {
      DistributionId,
      Domains: domains.map((Domain) => ({ Domain })),
      Enabled: false,
    });
    const { Id, Name, Arn } = created.DistributionTenant!;
    const answers = [];
    for (const Identifier of [Id, Name, Arn]) {
      answers.push(
        withoutMetadata(
          await retrying(() =>
            cloudfront.getManagedCertificateDetails({
              Identifier: Identifier!,
            }),
          ),
        ),
      );
    }
    expect(answers[1]).toEqual(answers[0]);
    expect(answers[2]).toEqual(answers[0]);
    const details = answers[0].ManagedCertificateDetails!;
    expect(Object.keys(details).sort()).toEqual([
      "CertificateArn",
      "CertificateStatus",
      "ValidationTokenDetails",
      "ValidationTokenHost",
    ]);
    expect(details.CertificateStatus).toBe("pending-validation");
    expect(details.ValidationTokenHost).toBe("self-hosted");
    expect(details.ValidationTokenDetails!.map((d) => d.Domain).sort()).toEqual(
      domains,
    );
    const account = Arn!.split(":")[4];
    for (const {
      Domain,
      RedirectFrom,
      RedirectTo,
    } of details.ValidationTokenDetails!) {
      const token = RedirectFrom!.match(
        /^(.+)\/\.well-known\/pki-validation\/([0-9a-f]+\.txt)$/,
      );
      expect(token![1]).toBe(Domain);
      expect(RedirectTo).toBe(
        `validation.us-east-1.acm-validations.aws/${account}/.well-known/pki-validation/${token![2]}`,
      );
    }
    trackCertificate(details.CertificateArn!);
    const { Certificate } = await acm.describeCertificate({
      CertificateArn: details.CertificateArn,
    });
    expect(Certificate!.Status).toBe("PENDING_VALIDATION");
    expect(Certificate!.ManagedBy).toBe("CLOUDFRONT");
    expect(
      [Certificate!.DomainName, ...(Certificate!.SubjectAlternativeNames ?? [])]
        .filter((name, index, all) => all.indexOf(name) === index)
        .sort(),
    ).toEqual(domains);
  },
);

test(
  "UpdateDistributionTenant that adds a domain, without a ManagedCertificateRequest, makes CloudFront request a new certificate for all the tenant's domains, and the previous certificate stays in ACM",
  { tags: ["cost"] },
  async () => {
    const firstDomain = domainName("add-a");
    const created = await tenant("add-domain", {
      DistributionId,
      Domains: [{ Domain: firstDomain }],
      Enabled: false,
    });
    const Id = created.DistributionTenant!.Id;
    const before = (
      await retrying(() =>
        cloudfront.getManagedCertificateDetails({ Identifier: Id }),
      )
    ).ManagedCertificateDetails!;
    trackCertificate(before.CertificateArn!);
    const secondDomain = domainName("add-b");
    await retrying(() =>
      cloudfront.updateDistributionTenant({
        Id,
        IfMatch: created.ETag,
        Domains: [{ Domain: firstDomain }, { Domain: secondDomain }],
      }),
    );
    const after = (
      await retrying(() =>
        cloudfront.getManagedCertificateDetails({ Identifier: Id }),
      )
    ).ManagedCertificateDetails!;
    trackCertificate(after.CertificateArn!);
    expect(after.CertificateArn).not.toBe(before.CertificateArn);
    expect(after.ValidationTokenDetails!.map((d) => d.Domain).sort()).toEqual(
      [firstDomain, secondDomain].sort(),
    );
    const { Certificate } = await acm.describeCertificate({
      CertificateArn: before.CertificateArn,
    });
    expect(Certificate!.Status).toBe("PENDING_VALIDATION");
  },
);

test(
  "GetManagedCertificateDetails of a tenant without domains is refused with EntityNotFound",
  { tags: ["cost"] },
  async () => {
    const created = await tenant("no-cert", {
      DistributionId,
      Domains: [],
      ManagedCertificateRequest: undefined,
      Enabled: false,
    });
    expectError(
      await failure(
        cloudfront.getManagedCertificateDetails({
          Identifier: created.DistributionTenant!.Id,
        }),
      ),
      AwsNotFoundError,
      {
        kind: "not found",
        code: "EntityNotFound",
        status: 404,
        message:
          "The specified CloudFront managed ACM certificate doesn't exist. Specify another certificate and try again.",
      },
    );
  },
);

test(
  "VerifyDnsConfiguration of a domain of the tenant, by the tenant's Id, Name or Arn, answers the domain with the status unknown-configuration when no DNS record points it to CloudFront, refuses a request without Domain or with a domain that the tenant doesn't have with InvalidArgument, and a tenant that doesn't exist with EntityNotFound",
  { tags: ["cost"] },
  async () => {
    const Domain = domainName("verify");
    const created = await tenant("verify", {
      DistributionId,
      Domains: [{ Domain }],
      Enabled: false,
    });
    const { Id, Name, Arn } = created.DistributionTenant!;
    for (const Identifier of [Id, Name!, Arn!]) {
      const answer = withoutMetadata(
        await retrying(() =>
          cloudfront.verifyDnsConfiguration({ Identifier, Domain }),
        ),
      );
      expect(answer).toEqual({
        DnsConfigurationList: [
          {
            Domain,
            Status: "unknown-configuration",
            Reason:
              "CloudFront can't determine the status for your domain name. If you're using Amazon Route 53 or another DNS provider, check the DNS record for this domain name.",
          },
        ],
      });
    }
    expectError(
      await failure(
        cloudfront.verifyDnsConfiguration({ Identifier: Id } as never),
      ),
      AwsInvalidInputError,
      invalid("Invalid parameter received."),
    );
    for (const other of [domainName("other"), "example.com", "not a domain"]) {
      expectError(
        await failure(
          cloudfront.verifyDnsConfiguration({ Identifier: Id, Domain: other }),
        ),
        AwsInvalidInputError,
        invalid(
          "The specified domain name isn't associated with the distribution tenant. Specify another domain name and try again.",
        ),
      );
      await sleep(500);
    }
    expectError(
      await failure(
        cloudfront.verifyDnsConfiguration({
          Identifier: "dt_3NQV9hojEqdgG0vUiOXXXwHaUZp",
          Domain,
        }),
      ),
      AwsNotFoundError,
      tenantNotFound,
    );
  },
);

test(
  "several tenants can have the same inactive domain, with OnDomainTakeover allow or without it, and each keeps it, while GetDistributionTenantByDomain finds none of them",
  { tags: ["cost"] },
  async () => {
    const Domain = domainName("shared");
    const ids = [];
    for (const OnDomainTakeover of [undefined, undefined, "allow" as const]) {
      const created = await tenant("shared", {
        DistributionId,
        Domains: [{ Domain }],
        OnDomainTakeover,
        Enabled: false,
      });
      expect(created.DistributionTenant!.Domains).toEqual([
        { Domain, Status: "inactive", ServeOn: "any" },
      ]);
      ids.push(created.DistributionTenant!.Id);
    }
    for (const Identifier of ids) {
      const read = await retrying(() =>
        cloudfront.getDistributionTenant({ Identifier }),
      );
      expect(read.DistributionTenant!.Domains).toEqual([
        { Domain, Status: "inactive", ServeOn: "any" },
      ]);
    }
    expectError(
      await failure(cloudfront.getDistributionTenantByDomain({ Domain })),
      AwsNotFoundError,
      tenantNotFound,
    );
  },
);

test(
  "ListDomainConflicts refuses a tenant whose certificate isn't issued, a multi-tenant distribution, both or neither of a tenant and a distribution with InvalidArgument, and a tenant that doesn't exist with EntityNotFound",
  { tags: ["cost"] },
  async () => {
    const Domain = domainName("conflicts");
    const created = await tenant("conflicts", {
      DistributionId,
      Domains: [{ Domain }],
      Enabled: false,
    });
    const Id = created.DistributionTenant!.Id;
    const cases = [
      [
        { DistributionTenantId: Id },
        invalid(
          "There must be at least one certificate in the distribution tenant or distribution, or there must be a managed certificate request",
        ),
      ],
      [
        { DistributionId },
        invalid(
          "The specified distribution is an invalid type for the request.",
        ),
      ],
      [
        { DistributionId, DistributionTenantId: Id },
        invalid("You can only select one resource at a time."),
      ],
      [{}, invalid("Your request must specify all required parameters.")],
    ] as const;
    for (const [DomainControlValidationResource, entry] of cases) {
      expectError(
        await failure(
          cloudfront.listDomainConflicts({
            Domain,
            DomainControlValidationResource,
          }),
        ),
        AwsInvalidInputError,
        entry,
      );
      await sleep(500);
    }
    expectError(
      await failure(
        cloudfront.listDomainConflicts({
          Domain,
          DomainControlValidationResource: {
            DistributionTenantId: "dt_3NQV9hojEqdgG0vUiOXXXwHaUZp",
          },
        }),
      ),
      AwsNotFoundError,
      tenantNotFound,
    );
  },
);

test(
  "UpdateDomainAssociation of an inactive domain is refused with EntityNotFound, before it checks IfMatch",
  { tags: ["cost"] },
  async () => {
    const Domain = domainName("move");
    await tenant("move-from", {
      DistributionId,
      Domains: [{ Domain }],
      Enabled: false,
    });
    const target = await tenant("move-to", {
      DistributionId,
      Enabled: false,
    });
    const DistributionTenantId = target.DistributionTenant!.Id;
    for (const IfMatch of [target.ETag, "EXXXXXXXXXXXX", undefined]) {
      expectError(
        await failure(
          cloudfront.updateDomainAssociation({
            Domain,
            TargetResource: { DistributionTenantId },
            IfMatch: IfMatch as string,
          }),
        ),
        AwsNotFoundError,
        {
          kind: "not found",
          code: "EntityNotFound",
          status: 404,
          message:
            "The provided Domain Name is not associated with any Resource.",
        },
      );
      await sleep(500);
    }
    const read = await retrying(() =>
      cloudfront.getDistributionTenant({ Identifier: DistributionTenantId }),
    );
    expect(read.ETag).toBe(target.ETag);
  },
);
