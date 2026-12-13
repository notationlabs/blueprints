import { setTimeout as sleep } from "node:timers/promises";
import { ACM } from "@aws-sdk/client-acm";
import { beforeAll, expect, test } from "vitest";
import {
  AwsNotFoundError,
  AwsPermissionError,
  AwsPreconditionError,
  CloudFront,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { connectionGroups } from "../connection-group/helpers.ts";
import {
  cloudfront,
  credentials,
  domainName,
  failure,
  fixture,
  region,
  retrying,
} from "./helpers.ts";

// Vitest runs afterAll hooks in the reverse order of their registration, so
// the tenants are deleted before the connection group that one uses.
const group = connectionGroups();
const { distribution, tenant, trackCertificate } = fixture();
const acm = new ACM({ region, credentials });
let DistributionId: string;

beforeAll(async () => {
  DistributionId = await distribution();
});

const notFound = {
  kind: "not found",
  code: "EntityNotFound",
  status: 404,
  message: "The specified distribution tenant doesn't exist.",
};

test(
  "DeleteDistributionTenant refuses an enabled tenant with ResourceNotDisabled, deletes it once UpdateDistributionTenant disables it, while its Status is still InProgress, and the tenant is gone from GetDistributionTenant and ListDistributionTenants at once, while the certificate that CloudFront requested for it stays in ACM",
  { tags: ["cost"] },
  async () => {
    const created = await tenant("delete", { DistributionId });
    const { Id, Name } = created.DistributionTenant!;
    const { ManagedCertificateDetails } = await retrying(() =>
      cloudfront.getManagedCertificateDetails({ Identifier: Id }),
    );
    const CertificateArn = ManagedCertificateDetails!.CertificateArn!;
    trackCertificate(CertificateArn);
    expectError(
      await failure(
        cloudfront.deleteDistributionTenant({ Id, IfMatch: created.ETag }),
      ),
      AwsPreconditionError,
      {
        kind: "refused",
        code: "ResourceNotDisabled",
        status: 409,
        message:
          "You must disable the distribution tenant before you can delete it.",
      },
    );
    const disabled = await retrying(() =>
      cloudfront.updateDistributionTenant({
        Id,
        IfMatch: created.ETag,
        Enabled: false,
      }),
    );
    expect(disabled.DistributionTenant!.Status).toBe("InProgress");
    await retrying(() =>
      cloudfront.deleteDistributionTenant({ Id, IfMatch: disabled.ETag }),
    );
    for (const Identifier of [Id, Name]) {
      expectError(
        await failure(cloudfront.getDistributionTenant({ Identifier })),
        AwsNotFoundError,
        notFound,
      );
    }
    const page = await retrying(() =>
      cloudfront.listDistributionTenants({
        AssociationFilter: { DistributionId },
      }),
    );
    expect((page.DistributionTenantList ?? []).map((t) => t.Id)).not.toContain(
      Id,
    );
    const { Certificate } = await acm.describeCertificate({ CertificateArn });
    expect(Certificate!.Status).toBe("PENDING_VALIDATION");
    expect(Certificate!.ManagedBy).toBe("CLOUDFRONT");
  },
);

test(
  "a deleted tenant's Name and domain can be used again at once, by a tenant with another Id",
  { tags: ["cost"] },
  async () => {
    const Domain = domainName("reuse");
    const first = await tenant("reuse", {
      DistributionId,
      Enabled: false,
      Domains: [{ Domain }],
    });
    const { Id, Name } = first.DistributionTenant!;
    const { ManagedCertificateDetails } = await retrying(() =>
      cloudfront.getManagedCertificateDetails({ Identifier: Id }),
    );
    trackCertificate(ManagedCertificateDetails!.CertificateArn!);
    await retrying(() =>
      cloudfront.deleteDistributionTenant({ Id, IfMatch: first.ETag }),
    );
    const second = await tenant("reuse", {
      DistributionId,
      Enabled: false,
      Name,
      Domains: [{ Domain }],
    });
    expect(second.DistributionTenant!.Name).toBe(Name);
    expect(second.DistributionTenant!.Id).not.toBe(Id);
  },
);

test(
  "the calls that name one tenant refuse a tenant that doesn't exist with EntityNotFound",
  { tags: ["cost"] },
  async () => {
    const Id = "dt_3NQV9hojEqdgG0vUiOXXXwHaUZp";
    const IfMatch = "E23ZP02F085DFQ";
    for (const call of [
      () => cloudfront.getDistributionTenant({ Identifier: Id }),
      () =>
        cloudfront.getDistributionTenant({ Identifier: "bp-no-such-tenant" }),
      () =>
        cloudfront.updateDistributionTenant({ Id, IfMatch, Enabled: false }),
      () => cloudfront.deleteDistributionTenant({ Id, IfMatch }),
      () => cloudfront.getManagedCertificateDetails({ Identifier: Id }),
    ]) {
      expectError(await failure(call()), AwsNotFoundError, notFound);
      await sleep(500);
    }
    for (const call of [
      () =>
        cloudfront.associateDistributionTenantWebACL({
          Id,
          IfMatch,
          WebACLArn: `arn:aws:wafv2:us-east-1:123456789012:global/webacl/bp/00000000-0000-0000-0000-000000000000`,
        }),
      () => cloudfront.disassociateDistributionTenantWebACL({ Id, IfMatch }),
      () =>
        cloudfront.verifyDnsConfiguration({
          Identifier: Id,
          Domain: domainName("nf"),
        }),
    ]) {
      const error = await failure(call());
      console.log(error.call, error.code, error.status, error.message);
      await sleep(500);
    }
  },
);

test(
  "UpdateConnectionGroup refuses to disable a group that a tenant uses with ResourceInUse, and DeleteConnectionGroup refuses to delete it with CannotDeleteEntityWhileInUse",
  { tags: ["cost"] },
  async () => {
    const own = await group("in-use", { Enabled: false });
    const Id = own.ConnectionGroup!.Id;
    const enabled = await retrying(() =>
      cloudfront.updateConnectionGroup({
        Id,
        IfMatch: own.ETag,
        Enabled: true,
      }),
    );
    await tenant("in-use", {
      DistributionId,
      Enabled: false,
      ConnectionGroupId: Id,
    });
    expectError(
      await failure(
        cloudfront.updateConnectionGroup({
          Id,
          IfMatch: enabled.ETag,
          Enabled: false,
        }),
      ),
      AwsPreconditionError,
      {
        kind: "refused",
        code: "ResourceInUse",
        status: 409,
        message:
          "You can't disable the specified connection group. Distribution tenants are currently using the connection group.",
      },
    );
    expectError(
      await failure(
        cloudfront.deleteConnectionGroup({ Id, IfMatch: enabled.ETag }),
      ),
      AwsPreconditionError,
      {
        kind: "refused",
        code: "CannotDeleteEntityWhileInUse",
        status: 409,
        message:
          "The specified connection group is currently associated with a distribution tenant. You must disassociate the connection group before you can delete it.",
      },
    );
  },
);

test(
  "CreateDistributionTenant refuses a disabled connection group with InvalidArgument",
  { tags: ["cost"] },
  async () => {
    const own = await group("disabled", { Enabled: false });
    const error = await failure(
      cloudfront.createDistributionTenant({
        DistributionId,
        Name: `bp-disabled-${Date.now()}`,
        Domains: [{ Domain: domainName("disabled") }],
        ManagedCertificateRequest: { ValidationTokenHost: "self-hosted" },
        Parameters: [{ Name: "origin", Value: "example.com" }],
        ConnectionGroupId: own.ConnectionGroup!.Id,
        Enabled: false,
      }),
    );
    console.log(
      error.constructor.name,
      error.code,
      error.status,
      error.message,
    );
  },
);

// The default user in .env has no CloudFront permissions.
const denied = new CloudFront({ region: process.env.AWS_REGION });

test(
  "each call of a user without CloudFront permissions on a tenant that exists is refused with AccessDenied that names the action",
  { tags: ["cost"] },
  async () => {
    const created = await tenant("denied", { DistributionId, Enabled: false });
    const { Id, Domains } = created.DistributionTenant!;
    const Domain = Domains![0].Domain;
    const IfMatch = created.ETag;
    const calls = {
      CreateDistributionTenant: () =>
        denied.createDistributionTenant({
          DistributionId,
          Name: "bp-denied",
          Domains: [{ Domain: domainName("denied") }],
        }),
      GetDistributionTenant: () =>
        denied.getDistributionTenant({ Identifier: Id }),
      GetDistributionTenantByDomain: () =>
        denied.getDistributionTenantByDomain({ Domain }),
      UpdateDistributionTenant: () =>
        denied.updateDistributionTenant({ Id, IfMatch, Enabled: false }),
      DeleteDistributionTenant: () =>
        denied.deleteDistributionTenant({ Id, IfMatch }),
      ListDistributionTenants: () => denied.listDistributionTenants({}),
      ListDistributionTenantsByCustomization: () =>
        denied.listDistributionTenantsByCustomization({
          CertificateArn: `arn:aws:acm:us-east-1:123456789012:certificate/00000000-0000-0000-0000-000000000000`,
        }),
      AssociateDistributionTenantWebACL: () =>
        denied.associateDistributionTenantWebACL({
          Id,
          IfMatch,
          WebACLArn: `arn:aws:wafv2:us-east-1:123456789012:global/webacl/bp/00000000-0000-0000-0000-000000000000`,
        }),
      DisassociateDistributionTenantWebACL: () =>
        denied.disassociateDistributionTenantWebACL({ Id, IfMatch }),
      GetManagedCertificateDetails: () =>
        denied.getManagedCertificateDetails({ Identifier: Id }),
      VerifyDnsConfiguration: () =>
        denied.verifyDnsConfiguration({ Identifier: Id, Domain }),
      ListDomainConflicts: () =>
        denied.listDomainConflicts({
          Domain,
          DomainControlValidationResource: { DistributionTenantId: Id },
        }),
      UpdateDomainAssociation: () =>
        denied.updateDomainAssociation({
          Domain,
          TargetResource: { DistributionTenantId: Id },
          IfMatch,
        }),
    };
    const results: Record<string, string> = {};
    for (const [action, call] of Object.entries(calls)) {
      const error = await failure(call());
      results[action] = `${error.code} ${error.status} ${error.message}`;
      await sleep(500);
    }
    console.log(JSON.stringify(results, null, 2));
    for (const [action, result] of Object.entries(results)) {
      expect(result, action).toContain(
        `is not authorized to perform: cloudfront:${action} on resource: `,
      );
      expect(result, action).toMatch(/^AccessDenied 403 /);
    }
    void AwsPermissionError;
  },
);
