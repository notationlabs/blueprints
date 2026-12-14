import { setTimeout as sleep } from "node:timers/promises";
import { beforeAll, expect, test } from "vitest";
import { AwsNotFoundError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError, expectLeftOut } from "../../../helpers.ts";
import { retrying } from "../connection-group/helpers.ts";
import {
  cloudfront,
  domainName,
  failure,
  fixture,
  requiredParameter,
  withoutMetadata,
} from "./helpers.ts";

const { distribution, tenant } = fixture();
let DistributionId: string;

beforeAll(async () => {
  DistributionId = await distribution();
});

async function listAll(filter?: {
  DistributionId?: string;
  ConnectionGroupId?: string;
}) {
  const items = [];
  let Marker: string | undefined;
  do {
    const page = await retrying(() =>
      cloudfront.listDistributionTenants({ AssociationFilter: filter, Marker }),
    );
    items.push(...(page.DistributionTenantList ?? []));
    Marker = page.NextMarker;
  } while (Marker);
  return items;
}

test(
  "CreateDistributionTenant with a Name, a domain, the required parameter and a self-hosted managed certificate answers the tenant enabled, InProgress, in the account's default connection group, with its domain inactive and served on any IP, the parameter that it sent and not the optional one, and the ARN of its Id",
  { tags: ["cost"] },
  async () => {
    const Domain = domainName("create");
    const created = withoutMetadata(
      await tenant("create", { DistributionId, Domains: [{ Domain }] }),
    );
    const sent = created.DistributionTenant!;
    expect(Object.keys(sent).sort()).toEqual(
      [
        "Arn",
        "ConnectionGroupId",
        "CreatedTime",
        "DistributionId",
        "Domains",
        "Enabled",
        "Id",
        "LastModifiedTime",
        "Name",
        "Parameters",
        "Status",
      ].sort(),
    );
    expect(sent.Id).toMatch(/^dt_[A-Za-z0-9]{27}$/);
    expect(sent.Arn).toMatch(
      new RegExp(
        `^arn:aws:cloudfront::\\d{12}:distribution-tenant/${sent.Id}$`,
      ),
    );
    expect(sent.DistributionId).toBe(DistributionId);
    expect(sent.Domains).toEqual([
      { Domain, Status: "inactive", ServeOn: "any" },
    ]);
    expect(sent.Parameters).toEqual([
      { Name: requiredParameter, Value: "example.com" },
    ]);
    expect(sent.Enabled).toBe(true);
    expect(sent.Status).toBe("InProgress");
    expect(sent.LastModifiedTime).toEqual(sent.CreatedTime);
    const group = await retrying(() =>
      cloudfront.getConnectionGroup({ Identifier: sent.ConnectionGroupId! }),
    );
    expect(group.ConnectionGroup!.IsDefault).toBe(true);
    expect(group.ConnectionGroup!.Name).toBe(
      `CreatedByCloudFront-${sent.ConnectionGroupId}`,
    );
  },
);

test(
  "GetDistributionTenant reads the tenant at once by its Id, Name and Arn as CreateDistributionTenant answered it, ListDistributionTenants lists it with its ETag, also with an AssociationFilter of its distribution or its connection group, and GetDistributionTenantByDomain doesn't find it by its inactive domain",
  { tags: ["cost"] },
  async () => {
    const created = withoutMetadata(await tenant("read", { DistributionId }));
    const sent = created.DistributionTenant!;
    for (const Identifier of [sent.Id, sent.Name, sent.Arn]) {
      expect(
        withoutMetadata(
          await retrying(() =>
            cloudfront.getDistributionTenant({ Identifier }),
          ),
        ),
      ).toEqual(created);
    }
    const { Parameters, ...summary } = sent;
    for (const filter of [
      undefined,
      { DistributionId },
      { ConnectionGroupId: sent.ConnectionGroupId },
    ]) {
      const entry = (await listAll(filter)).find((item) => item.Id === sent.Id);
      expect(entry).toEqual({ ...summary, ETag: created.ETag });
    }
    expectError(
      await failure(
        cloudfront.getDistributionTenantByDomain({
          Domain: sent.Domains![0].Domain!,
        }),
      ),
      AwsNotFoundError,
      {
        kind: "not found",
        code: "EntityNotFound",
        status: 404,
        message: "The specified distribution tenant doesn't exist.",
      },
    );
  },
);

test(
  "CreateDistributionTenant with Tags answers them, and GetDistributionTenant, UpdateDistributionTenant and ListDistributionTenants leave them out, while ListTagsForResource of the tenant's Arn reads them, and TagResource and UntagResource change them",
  { tags: ["cost"] },
  async () => {
    const Tags = { Items: [{ Key: "bp", Value: "one" }] };
    const created = await tenant("tags", {
      DistributionId,
      Tags,
      Enabled: false,
    });
    const { Id, Arn } = created.DistributionTenant!;
    expect(created.DistributionTenant!.Tags).toEqual(Tags);
    const got = await retrying(() =>
      cloudfront.getDistributionTenant({ Identifier: Id }),
    );
    expect(got.DistributionTenant).not.toHaveProperty("Tags");
    const updated = await retrying(() =>
      cloudfront.updateDistributionTenant({ Id, IfMatch: got.ETag }),
    );
    expect(updated.DistributionTenant).not.toHaveProperty("Tags");
    const entry = (await listAll({ DistributionId })).find(
      (item) => item.Id === Id,
    );
    expect(entry).not.toHaveProperty("Tags");
    const listed = await retrying(() =>
      cloudfront.listTagsForResource({ Resource: Arn }),
    );
    expect(listed.Tags).toEqual(Tags);
    await retrying(() =>
      cloudfront.tagResource({
        Resource: Arn,
        Tags: { Items: [{ Key: "added", Value: "two" }] },
      }),
    );
    await retrying(() =>
      cloudfront.untagResource({ Resource: Arn, TagKeys: { Items: ["bp"] } }),
    );
    const changed = await retrying(() =>
      cloudfront.listTagsForResource({ Resource: Arn }),
    );
    expect(changed.Tags).toEqual({ Items: [{ Key: "added", Value: "two" }] });
  },
);

test(
  "no answer of CreateDistributionTenant, GetDistributionTenant, UpdateDistributionTenant or ListDistributionTenants has OnDomainTakeover, or the PrimaryDomainName and CertificateTransparencyLoggingPreference of the ManagedCertificateRequest",
  { tags: ["cost"] },
  async () => {
    const Domain = domainName("left-out");
    const created = await tenant("left-out", {
      DistributionId,
      Domains: [{ Domain }],
      ManagedCertificateRequest: {
        ValidationTokenHost: "self-hosted",
        PrimaryDomainName: Domain,
        CertificateTransparencyLoggingPreference: "disabled",
      },
      OnDomainTakeover: "reject",
      Enabled: false,
    });
    const Id = created.DistributionTenant!.Id;
    const got = await retrying(() =>
      cloudfront.getDistributionTenant({ Identifier: Id }),
    );
    const updated = await retrying(() =>
      cloudfront.updateDistributionTenant({
        Id,
        IfMatch: got.ETag,
        OnDomainTakeover: "allow",
        ManagedCertificateRequest: {
          ValidationTokenHost: "self-hosted",
          CertificateTransparencyLoggingPreference: "enabled",
        },
      }),
    );
    const listed = (await listAll({ DistributionId })).find(
      (item) => item.Id === Id,
    );
    const certificate = await retrying(() =>
      cloudfront.getManagedCertificateDetails({ Identifier: Id }),
    );
    expectLeftOut(
      {
        CreateDistributionTenant: withoutMetadata(created),
        GetDistributionTenant: withoutMetadata(got),
        UpdateDistributionTenant: withoutMetadata(updated),
        ListDistributionTenants: listed,
        GetManagedCertificateDetails: withoutMetadata(certificate),
      },
      {
        OnDomainTakeover: "reject",
        PrimaryDomainName: undefined,
        CertificateTransparencyLoggingPreference: "disabled",
        ManagedCertificateRequest: undefined,
      },
    );
    expectLeftOut(
      {
        UpdateDistributionTenant: withoutMetadata(updated),
      },
      {
        OnDomainTakeover: "allow",
        CertificateTransparencyLoggingPreference: "enabled",
      },
    );
    expect(certificate.ManagedCertificateDetails!.ValidationTokenHost).toBe(
      "self-hosted",
    );
  },
);

test(
  "a new tenant's Status changes from InProgress to Deployed, and nothing else of it changes",
  { tags: ["cost"] },
  async () => {
    const created = withoutMetadata(
      await tenant("deploy", { DistributionId, Enabled: false }),
    );
    const Identifier = created.DistributionTenant!.Id;
    const start = Date.now();
    let read;
    for (;;) {
      read = withoutMetadata(
        await retrying(() => cloudfront.getDistributionTenant({ Identifier })),
      );
      if (read.DistributionTenant!.Status !== "InProgress") break;
      expect(Date.now() - start).toBeLessThan(540_000);
      await sleep(15_000);
    }
    console.log(`Deployed after ${Math.round((Date.now() - start) / 1000)}s`);
    expect(read.DistributionTenant!.Status).toBe("Deployed");
    expect(read).toEqual({
      ...created,
      DistributionTenant: {
        ...created.DistributionTenant!,
        Status: "Deployed",
      },
    });
  },
);
