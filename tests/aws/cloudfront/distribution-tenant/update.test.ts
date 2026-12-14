import { beforeAll, expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsPreconditionError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { connectionGroups } from "../connection-group/helpers.ts";
import {
  cloudfront,
  domainName,
  failure,
  fixture,
  requiredParameter,
  retrying,
  withoutMetadata,
} from "./helpers.ts";

// Vitest runs afterAll hooks in the reverse order of their registration, so
// the tenants are deleted before the connection group that one may use.
const group = connectionGroups();
const { distribution, tenant, trackCertificate } = fixture();
let DistributionId: string;

beforeAll(async () => {
  DistributionId = await distribution();
});

const read = async (Identifier: string) =>
  withoutMetadata(
    await retrying(() => cloudfront.getDistributionTenant({ Identifier })),
  );

test(
  "UpdateDistributionTenant with only Enabled keeps Domains, Parameters, Customizations and ConnectionGroupId, answers the tenant as GetDistributionTenant then reads it, and keeps Id, Name, Arn, DistributionId and CreatedTime",
  { tags: ["cost"] },
  async () => {
    const created = await tenant("keep", {
      DistributionId,
      Customizations: {
        GeoRestrictions: { RestrictionType: "whitelist", Locations: ["GB"] },
      },
    });
    const before = created.DistributionTenant!;
    const Id = before.Id;
    const updated = withoutMetadata(
      await retrying(() =>
        cloudfront.updateDistributionTenant({
          Id,
          IfMatch: created.ETag,
          Enabled: false,
        }),
      ),
    );
    expect(updated.ETag).not.toBe(created.ETag);
    expect(await read(Id)).toEqual(updated);
    const after = updated.DistributionTenant!;
    expect(after.Enabled).toBe(false);
    for (const key of [
      "Id",
      "Name",
      "Arn",
      "DistributionId",
      "CreatedTime",
      "Domains",
      "Parameters",
      "ConnectionGroupId",
    ] as const) {
      expect(after[key]).toEqual(before[key]);
    }
    expect(after.Customizations).toEqual({
      GeoRestrictions: { RestrictionType: "whitelist", Locations: ["GB"] },
    });
    expect(after.LastModifiedTime!.getTime()).toBeGreaterThan(
      before.LastModifiedTime!.getTime(),
    );
  },
);

test(
  "UpdateDistributionTenant replaces the whole of Customizations: GeoRestrictions alone replaces GeoRestrictions, and an empty Customizations removes them",
  { tags: ["cost"] },
  async () => {
    const created = await tenant("custom", {
      DistributionId,
      Enabled: false,
      Customizations: {
        GeoRestrictions: {
          RestrictionType: "blacklist",
          Locations: ["FR", "DE"],
        },
        WebAcl: { Action: "disable" },
      },
    });
    const Id = created.DistributionTenant!.Id;
    const customizations = created.DistributionTenant!.Customizations!;
    expect(customizations.GeoRestrictions!.Locations!.slice().sort()).toEqual([
      "DE",
      "FR",
    ]);
    expect(customizations).toEqual({
      GeoRestrictions: {
        RestrictionType: "blacklist",
        Locations: expect.any(Array),
      },
      WebAcl: { Action: "disable" },
    });
    const first = await retrying(() =>
      cloudfront.updateDistributionTenant({
        Id,
        IfMatch: created.ETag,
        Customizations: {
          GeoRestrictions: { RestrictionType: "none" },
        },
      }),
    );
    expect(first.DistributionTenant!.Customizations).toEqual({
      GeoRestrictions: { RestrictionType: "none" },
    });
    const second = await retrying(() =>
      cloudfront.updateDistributionTenant({
        Id,
        IfMatch: first.ETag,
        Customizations: {},
      }),
    );
    expect(second.DistributionTenant).not.toHaveProperty("Customizations");
    expect((await read(Id)).DistributionTenant).not.toHaveProperty(
      "Customizations",
    );
  },
);

test(
  "UpdateDistributionTenant replaces Domains with the list that it sends, keeps the ServeOn and Status of each domain, and takes an empty list, after which the tenant has no domains",
  { tags: ["cost"] },
  async () => {
    const first = domainName("dom-a");
    const created = await tenant("domains", {
      DistributionId,
      Enabled: false,
      Domains: [{ Domain: first }],
    });
    const Id = created.DistributionTenant!.Id;
    // ACM keeps each certificate after CloudFront replaces the domain list.
    const rememberCertificate = async () => {
      const { ManagedCertificateDetails } = await retrying(() =>
        cloudfront.getManagedCertificateDetails({ Identifier: Id }),
      );
      trackCertificate(ManagedCertificateDetails!.CertificateArn!);
    };
    await rememberCertificate();
    const second = domainName("dom-b");
    const added = await retrying(() =>
      cloudfront.updateDistributionTenant({
        Id,
        IfMatch: created.ETag,
        Domains: [{ Domain: first }, { Domain: second }],
      }),
    );
    expect(
      added
        .DistributionTenant!.Domains!.slice()
        .sort((a, b) => a.Domain!.localeCompare(b.Domain!)),
    ).toEqual([
      { Domain: first, Status: "inactive", ServeOn: "any" },
      { Domain: second, Status: "inactive", ServeOn: "any" },
    ]);
    await rememberCertificate();
    const replaced = await retrying(() =>
      cloudfront.updateDistributionTenant({
        Id,
        IfMatch: added.ETag,
        Domains: [{ Domain: second }],
      }),
    );
    expect(replaced.DistributionTenant!.Domains).toEqual([
      { Domain: second, Status: "inactive", ServeOn: "any" },
    ]);
    await rememberCertificate();
    const emptied = await retrying(() =>
      cloudfront.updateDistributionTenant({
        Id,
        IfMatch: replaced.ETag,
        Domains: [],
      }),
    );
    expect(emptied.DistributionTenant!.Domains ?? []).toEqual([]);
    expect((await read(Id)).DistributionTenant!.Domains ?? []).toEqual([]);
  },
);

test(
  "UpdateDistributionTenant replaces Parameters with the list that it sends, and refuses a list without a parameter that the distribution requires with InvalidArgument",
  { tags: ["cost"] },
  async () => {
    const created = await tenant("params", { DistributionId, Enabled: false });
    const Id = created.DistributionTenant!.Id;
    const updated = await retrying(() =>
      cloudfront.updateDistributionTenant({
        Id,
        IfMatch: created.ETag,
        Parameters: [
          { Name: requiredParameter, Value: "example.org" },
          { Name: "path", Value: "/x" },
        ],
      }),
    );
    expect(updated.DistributionTenant!.Parameters).toEqual([
      { Name: requiredParameter, Value: "example.org" },
      { Name: "path", Value: "/x" },
    ]);
    const replaced = await retrying(() =>
      cloudfront.updateDistributionTenant({
        Id,
        IfMatch: updated.ETag,
        Parameters: [{ Name: requiredParameter, Value: "example.net" }],
      }),
    );
    expect(replaced.DistributionTenant!.Parameters).toEqual([
      { Name: requiredParameter, Value: "example.net" },
    ]);
    for (const Parameters of [[], [{ Name: "path", Value: "/y" }]]) {
      expectError(
        await failure(
          cloudfront.updateDistributionTenant({
            Id,
            IfMatch: replaced.ETag,
            Parameters,
          }),
        ),
        AwsInvalidInputError,
        {
          kind: "invalid input",
          code: "InvalidArgument",
          status: 400,
          message:
            "A parameter referenced in the multi-tenant distribution configuration is missing. Specify the parameter and try again.",
        },
      );
    }
    expect((await read(Id)).DistributionTenant!.Parameters).toEqual([
      { Name: requiredParameter, Value: "example.net" },
    ]);
  },
);

test(
  "UpdateDistributionTenant refuses a change of connection group or distribution while a managed certificate is pending",
  { tags: ["cost"] },
  async () => {
    const created = await tenant("pending-move", {
      DistributionId,
      Enabled: false,
    });
    const Id = created.DistributionTenant!.Id;
    const details = await retrying(() =>
      cloudfront.getManagedCertificateDetails({ Identifier: Id }),
    );
    expect(details.ManagedCertificateDetails!.CertificateStatus).toBe(
      "pending-validation",
    );
    const target = await group("pending-group");
    for (const change of [
      { ConnectionGroupId: target.ConnectionGroup!.Id },
      { DistributionId: await distribution() },
    ]) {
      expectError(
        await failure(
          cloudfront.updateDistributionTenant({
            Id,
            IfMatch: created.ETag,
            ...change,
          }),
        ),
        AwsInvalidInputError,
        {
          code: "InvalidArgument",
          status: 400,
          message:
            "You can't update a connection group or multi-tenant distribution while a CloudFront managed ACM certificate is pending.",
        },
      );
    }
    const after = await read(Id);
    expect(after.DistributionTenant!.DistributionId).toBe(DistributionId);
    expect(after.DistributionTenant!.ConnectionGroupId).toBe(
      created.DistributionTenant!.ConnectionGroupId,
    );
  },
);

test(
  "UpdateDistributionTenant moves the tenant to another connection group and back to the default one, and a ConnectionGroupId of '' is refused with InvalidArgument",
  { tags: ["cost"] },
  async () => {
    const created = await tenant("group", {
      DistributionId,
      Enabled: false,
      Domains: [],
      ManagedCertificateRequest: undefined,
    });
    const Id = created.DistributionTenant!.Id;
    const defaultGroup = created.DistributionTenant!.ConnectionGroupId!;
    const own = (await group("tenant-group")).ConnectionGroup!.Id;
    const moved = await retrying(() =>
      cloudfront.updateDistributionTenant({
        Id,
        IfMatch: created.ETag,
        ConnectionGroupId: own,
      }),
    );
    expect(moved.DistributionTenant!.ConnectionGroupId).toBe(own);
    expectError(
      await failure(
        cloudfront.updateDistributionTenant({
          Id,
          IfMatch: moved.ETag,
          ConnectionGroupId: "",
        }),
      ),
      AwsInvalidInputError,
      {
        kind: "invalid input",
        code: "InvalidArgument",
        status: 400,
        message: "ConnectionGroupId format is invalid",
      },
    );
    const back = await retrying(() =>
      cloudfront.updateDistributionTenant({
        Id,
        IfMatch: moved.ETag,
        ConnectionGroupId: defaultGroup,
      }),
    );
    expect(back.DistributionTenant!.ConnectionGroupId).toBe(defaultGroup);
  },
);

test(
  "UpdateDistributionTenant moves the tenant to another multi-tenant distribution",
  { tags: ["cost"] },
  async () => {
    const other = await distribution();
    const created = await tenant("move", {
      DistributionId,
      Enabled: false,
      Domains: [],
      ManagedCertificateRequest: undefined,
    });
    const Id = created.DistributionTenant!.Id;
    const moved = await retrying(() =>
      cloudfront.updateDistributionTenant({
        Id,
        IfMatch: created.ETag,
        DistributionId: other,
      }),
    );
    expect(moved.DistributionTenant!.DistributionId).toBe(other);
    expect((await read(Id)).DistributionTenant!.DistributionId).toBe(other);
  },
);

test(
  "UpdateDistributionTenant and DeleteDistributionTenant refuse a request without IfMatch with MalformedXML, one with an IfMatch that no version has with InvalidIfMatchVersion, and one with an earlier ETag with PreconditionFailed, and the tenant is unchanged",
  { tags: ["cost"] },
  async () => {
    const created = await tenant("if-match", {
      DistributionId,
      Enabled: false,
    });
    const Id = created.DistributionTenant!.Id;
    const current = await retrying(() =>
      cloudfront.updateDistributionTenant({
        Id,
        IfMatch: created.ETag,
        Customizations: { GeoRestrictions: { RestrictionType: "none" } },
      }),
    );
    const before = await read(Id);
    for (const error of [
      await failure(
        cloudfront.updateDistributionTenant({
          Id,
          IfMatch: undefined as never,
          Enabled: true,
        }),
      ),
      await failure(
        cloudfront.deleteDistributionTenant({
          Id,
          IfMatch: undefined as never,
        }),
      ),
    ]) {
      expectError(error, AwsInvalidInputError, {
        kind: "invalid input",
        code: "MalformedXML",
        status: 400,
        message:
          "1 validation error detected: Value null at 'ifMatch' failed to satisfy constraint: Member must not be null",
      });
    }
    for (const error of [
      await failure(
        cloudfront.updateDistributionTenant({
          Id,
          IfMatch: "EXXXXXXXXXXXX",
          Enabled: true,
        }),
      ),
      await failure(
        cloudfront.deleteDistributionTenant({ Id, IfMatch: "EXXXXXXXXXXXX" }),
      ),
    ]) {
      expectError(error, AwsInvalidInputError, {
        kind: "invalid input",
        code: "InvalidIfMatchVersion",
        status: 400,
        message:
          "The If-Match version is missing or not valid for the resource.",
      });
    }
    for (const error of [
      await failure(
        cloudfront.updateDistributionTenant({
          Id,
          IfMatch: created.ETag,
          Enabled: true,
        }),
      ),
      await failure(
        cloudfront.deleteDistributionTenant({ Id, IfMatch: created.ETag }),
      ),
    ]) {
      expectError(error, AwsPreconditionError, {
        kind: "refused",
        code: "PreconditionFailed",
        status: 412,
        message:
          "Your request is missing requirements for this operation. Update your request and try again.",
      });
    }
    const after = await read(Id);
    expect(after).toEqual(before);
    expect(after.ETag).toBe(current.ETag);
  },
);

test(
  "UpdateDistributionTenant refuses GeoRestrictions without RestrictionType and keeps the previous restrictions",
  { tags: ["cost"] },
  async () => {
    const GeoRestrictions = { RestrictionType: "none" as const };
    const created = await tenant("geo-update", {
      DistributionId,
      Customizations: { GeoRestrictions },
    });
    const Id = created.DistributionTenant!.Id;
    expectError(
      await failure(
        cloudfront.updateDistributionTenant({
          Id,
          IfMatch: created.ETag,
          Customizations: { GeoRestrictions: { Locations: ["GB"] } as never },
        }),
      ),
      AwsInvalidInputError,
      {
        code: "MalformedXML",
        status: 400,
        message:
          "1 validation error detected: Value null at 'customizations.geoRestrictions.restrictionType' failed to satisfy constraint: Member must not be null",
      },
    );
    expect(
      (await read(Id)).DistributionTenant!.Customizations!.GeoRestrictions,
    ).toEqual(GeoRestrictions);
  },
);
