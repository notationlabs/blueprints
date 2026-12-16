import { resolveCname } from "node:dns/promises";
import { ACM } from "@aws-sdk/client-acm";
import { expect, test } from "vitest";
import { certificateFixture } from "../certificate.ts";
import { connectionGroups } from "../connection-group/helpers.ts";
import {
  cloudfront,
  credentials,
  domainName,
  fixture,
  region,
  retrying,
} from "./helpers.ts";

const { issue, cname } = certificateFixture();
const connectionGroup = connectionGroups();
const { distribution, tenant } = fixture();

test(
  "an issued ACM certificate activates the tenant's domain, lookup omits Tags, domain conflicts mask the tenant and account IDs, and the routing CNAME gives valid DNS configuration",
  { tags: ["cost"], timeout: 2_100_000 },
  async () => {
    const Domain = domainName("custom-cert");
    const CertificateArn = await issue(Domain);
    const acm = new ACM({ region, credentials });
    const { Certificate } = await acm.describeCertificate({ CertificateArn });
    expect(Certificate).toMatchObject({
      CertificateArn,
      DomainName: Domain,
      Status: "ISSUED",
    });

    const { ConnectionGroup } = await connectionGroup("cert");
    const { Id: ConnectionGroupId, RoutingEndpoint } = ConnectionGroup;
    await cname(Domain, RoutingEndpoint);
    await expect
      .poll(() => resolveCname(Domain), { interval: 2_000, timeout: 60_000 })
      .toEqual([RoutingEndpoint]);

    const DistributionId = await distribution();
    const Customizations = { Certificate: { Arn: CertificateArn } };
    const Tags = { Items: [{ Key: "bp", Value: "custom-certificate" }] };
    const { DistributionTenant: created } = await tenant("custom-cert", {
      DistributionId,
      ConnectionGroupId,
      Domains: [{ Domain }],
      Customizations,
      Tags,
      ManagedCertificateRequest: undefined,
      Enabled: true,
    });
    const { Id, Arn } = created;
    expect(created.Customizations).toMatchObject(Customizations);
    expect(created.Tags).toEqual(Tags);

    await expect
      .poll(
        async () => {
          const { DistributionTenant } = await retrying(() =>
            cloudfront.getDistributionTenantByDomain({ Domain }),
          );
          return DistributionTenant;
        },
        { interval: 5_000, timeout: 120_000 },
      )
      .toMatchObject({
        Id,
        Arn,
        DistributionId,
        ConnectionGroupId,
        Customizations,
        Domains: [{ Domain, Status: "active", ServeOn: "any" }],
      });
    const { DistributionTenant } = await retrying(() =>
      cloudfront.getDistributionTenantByDomain({ Domain }),
    );
    expect(DistributionTenant).not.toHaveProperty("Tags");

    const { DomainConflicts } = await retrying(() =>
      cloudfront.listDomainConflicts({
        Domain,
        DomainControlValidationResource: { DistributionTenantId: Id },
      }),
    );
    expect(DomainConflicts).toContainEqual({
      Domain,
      ResourceType: "distribution-tenant",
      ResourceId: `***************${Id.slice(15)}`,
      AccountId: `******${Arn.split(":")[4].slice(6)}`,
    });

    const { DistributionTenantList } = await retrying(() =>
      cloudfront.listDistributionTenantsByCustomization({ CertificateArn }),
    );
    expect(DistributionTenantList.map((item) => item.Id)).toContain(Id);

    await expect
      .poll(
        async () => {
          const { DnsConfigurationList } = await retrying(() =>
            cloudfront.verifyDnsConfiguration({ Identifier: Id, Domain }),
          );
          return DnsConfigurationList;
        },
        { interval: 5_000, timeout: 120_000 },
      )
      .toEqual([
        expect.objectContaining({ Domain, Status: "valid-configuration" }),
      ]);
  },
);
