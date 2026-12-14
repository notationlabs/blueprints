import { setTimeout as sleep } from "node:timers/promises";
import { WAFV2 } from "@aws-sdk/client-wafv2";
import { afterAll, beforeAll, expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsNotFoundError,
  AwsPreconditionError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  cloudfront,
  credentials,
  failure,
  fixture,
  name,
  region,
  retrying,
  withoutMetadata,
} from "./helpers.ts";

// CloudFront uses global web ACLs in us-east-1. Vitest runs afterAll hooks
// in the reverse order of their registration, so the tenants that use the
// web ACLs are deleted first.
const waf = new WAFV2({ region, credentials });
type Scope = "CLOUDFRONT" | "REGIONAL";
const acls: { Name: string; Id: string; Scope: Scope }[] = [];
afterAll(async () => {
  for (const { Name, Id, Scope } of acls) {
    for (let attempt = 0; ; attempt++) {
      try {
        const { LockToken } = await waf.getWebACL({
          Name,
          Id,
          Scope,
        });
        await waf.deleteWebACL({ Name, Id, Scope, LockToken });
        break;
      } catch (error) {
        const code = (error as { name?: string }).name;
        if (code === "WAFNonexistentItemException") break;
        if (attempt < 10) {
          await sleep(15_000);
          continue;
        }
        throw error;
      }
    }
  }
}, 600_000);
const { distribution, tenant } = fixture();
let DistributionId: string;
let first: string;
let second: string;

async function webAcl(Scope: Scope) {
  const Name = name("acl");
  const { Summary } = await waf.createWebACL({
    Name,
    Scope,
    DefaultAction: { Allow: {} },
    VisibilityConfig: {
      SampledRequestsEnabled: false,
      CloudWatchMetricsEnabled: false,
      MetricName: Name,
    },
  });
  acls.push({ Name, Id: Summary!.Id!, Scope });
  return Summary!.ARN!;
}

beforeAll(async () => {
  DistributionId = await distribution();
  first = await webAcl("CLOUDFRONT");
  second = await webAcl("CLOUDFRONT");
}, 600_000);

const read = async (Identifier: string) =>
  withoutMetadata(
    await retrying(() => cloudfront.getDistributionTenant({ Identifier })),
  );

async function listedFor(WebACLArn: string) {
  const ids = [];
  let Marker: string | undefined;
  do {
    const page = await retrying(() =>
      cloudfront.listDistributionTenantsByCustomization({ WebACLArn, Marker }),
    );
    ids.push(...(page.DistributionTenantList ?? []).map((item) => item.Id));
    Marker = page.NextMarker;
  } while (Marker);
  return ids;
}

const notValid = {
  kind: "invalid input",
  code: "InvalidArgument",
  status: 400,
  message:
    "The specified web ACL isn't valid. Specify a web ACL that was previously validated and try again.",
};

test(
  "AssociateDistributionTenantWebACL sets the tenant's Customizations.WebAcl to the action override and the web ACL, keeps its GeoRestrictions, makes its LastModifiedTime later, answers the tenant's Id, the web ACL and the new ETag, replaces a web ACL that the tenant has, and ListDistributionTenantsByCustomization lists the tenant under its current web ACL only",
  { tags: ["cost"] },
  async () => {
    const GeoRestrictions = {
      RestrictionType: "whitelist" as const,
      Locations: ["GB"],
    };
    const created = await tenant("associate", {
      DistributionId,
      Enabled: false,
      Customizations: { GeoRestrictions },
    });
    const Id = created.DistributionTenant!.Id;
    const associated = withoutMetadata(
      await retrying(() =>
        cloudfront.associateDistributionTenantWebACL({
          Id,
          WebACLArn: first,
          IfMatch: created.ETag,
        }),
      ),
    );
    expect(associated.Id).toBe(Id);
    expect(associated.WebACLArn).toBe(first);
    const afterFirst = await read(Id);
    expect(afterFirst.ETag).toBe(associated.ETag);
    expect(
      afterFirst.DistributionTenant!.LastModifiedTime!.getTime(),
    ).toBeGreaterThan(created.DistributionTenant!.LastModifiedTime!.getTime());
    expect(afterFirst.DistributionTenant!.Customizations).toEqual({
      GeoRestrictions,
      WebAcl: { Action: "override", Arn: first },
    });
    const replaced = await retrying(() =>
      cloudfront.associateDistributionTenantWebACL({
        Id,
        WebACLArn: second,
        IfMatch: associated.ETag,
      }),
    );
    expect((await read(Id)).DistributionTenant!.Customizations).toEqual({
      GeoRestrictions,
      WebAcl: { Action: "override", Arn: second },
    });
    expect(await listedFor(second)).toContain(Id);
    expect(await listedFor(first)).not.toContain(Id);
    void replaced;
  },
);

test(
  "DisassociateDistributionTenantWebACL removes the tenant's Customizations.WebAcl that CreateDistributionTenant set, keeps its GeoRestrictions, makes its LastModifiedTime later, answers the tenant's Id and the new ETag, and succeeds on a tenant without a web ACL",
  { tags: ["cost"] },
  async () => {
    const GeoRestrictions = {
      RestrictionType: "blacklist" as const,
      Locations: ["FR"],
    };
    const created = await tenant("disassociate", {
      DistributionId,
      Enabled: false,
      Customizations: {
        GeoRestrictions,
        WebAcl: { Action: "override", Arn: first },
      },
    });
    const Id = created.DistributionTenant!.Id;
    const removed = withoutMetadata(
      await retrying(() =>
        cloudfront.disassociateDistributionTenantWebACL({
          Id,
          IfMatch: created.ETag,
        }),
      ),
    );
    expect(Object.keys(removed).sort()).toEqual(["ETag", "Id"]);
    expect(removed.Id).toBe(Id);
    const beforeRemove = created.DistributionTenant!.LastModifiedTime!;
    const afterRemove = await read(Id);
    expect(afterRemove.ETag).toBe(removed.ETag);
    expect(
      afterRemove.DistributionTenant!.LastModifiedTime!.getTime(),
    ).toBeGreaterThan(beforeRemove.getTime());
    expect(afterRemove.DistributionTenant!.Customizations).toEqual({
      GeoRestrictions,
    });
    const again = await retrying(() =>
      cloudfront.disassociateDistributionTenantWebACL({
        Id,
        IfMatch: removed.ETag,
      }),
    );
    expect(again.ETag).not.toBe(removed.ETag);
    expect((await read(Id)).DistributionTenant!.Customizations).toEqual({
      GeoRestrictions,
    });
  },
);

test(
  "AssociateDistributionTenantWebACL and DisassociateDistributionTenantWebACL refuse a request without IfMatch or with one that no version has with InvalidIfMatchVersion and one with an earlier ETag with PreconditionFailed, and AssociateDistributionTenantWebACL refuses a web ACL that doesn't exist, isn't an ARN, is empty or is regional with InvalidArgument, and the tenant is unchanged",
  { tags: ["cost"] },
  async () => {
    const created = await tenant("acl-refusals", {
      DistributionId,
      Enabled: false,
    });
    const Id = created.DistributionTenant!.Id;
    const current = await retrying(() =>
      cloudfront.associateDistributionTenantWebACL({
        Id,
        WebACLArn: first,
        IfMatch: created.ETag,
      }),
    );
    const before = await read(Id);
    const badVersion = {
      kind: "invalid input",
      code: "InvalidIfMatchVersion",
      status: 400,
      message: "The If-Match version is missing or not valid for the resource.",
    };
    for (const IfMatch of [undefined, "EXXXXXXXXXXXX"]) {
      expectError(
        await failure(
          cloudfront.associateDistributionTenantWebACL({
            Id,
            WebACLArn: second,
            IfMatch: IfMatch as string,
          }),
        ),
        AwsInvalidInputError,
        badVersion,
      );
      expectError(
        await failure(
          cloudfront.disassociateDistributionTenantWebACL({
            Id,
            IfMatch: IfMatch as string,
          }),
        ),
        AwsInvalidInputError,
        badVersion,
      );
    }
    const stale = {
      kind: "refused",
      code: "PreconditionFailed",
      status: 412,
      message:
        "Your request is missing requirements for this operation. Update your request and try again.",
    };
    expectError(
      await failure(
        cloudfront.associateDistributionTenantWebACL({
          Id,
          WebACLArn: second,
          IfMatch: created.ETag,
        }),
      ),
      AwsPreconditionError,
      stale,
    );
    expectError(
      await failure(
        cloudfront.disassociateDistributionTenantWebACL({
          Id,
          IfMatch: created.ETag,
        }),
      ),
      AwsPreconditionError,
      stale,
    );
    for (const WebACLArn of [
      first.replace(/\/[0-9a-f]{8}-/, "/00000000-"),
      "not-an-arn",
      "",
      await webAcl("REGIONAL"),
    ]) {
      expectError(
        await failure(
          cloudfront.associateDistributionTenantWebACL({
            Id,
            WebACLArn,
            IfMatch: current.ETag,
          }),
        ),
        AwsInvalidInputError,
        notValid,
      );
      await sleep(500);
    }
    expect(await read(Id)).toEqual(before);
  },
);

test(
  "CreateDistributionTenant and UpdateDistributionTenant refuse a WebAcl with the action override without an Arn, with the action disable and an Arn, or with an Arn of no web ACL with InvalidArgument, and one without an Action with MalformedXML",
  { tags: ["cost"] },
  async () => {
    const created = await tenant("acl-customization", {
      DistributionId,
      Enabled: false,
    });
    const Id = created.DistributionTenant!.Id;
    const missing = first.replace(/\/[0-9a-f]{8}-/, "/00000000-");
    const cases = [
      [
        { Action: "override" },
        AwsInvalidInputError,
        {
          kind: "invalid input",
          code: "InvalidArgument",
          status: 400,
          message:
            "The distribution tenant contains one or more customizations where a value is missing for an override action.",
        },
      ],
      [
        { Action: "disable", Arn: first },
        AwsInvalidInputError,
        {
          kind: "invalid input",
          code: "InvalidArgument",
          status: 400,
          message:
            "The distribution tenant contains one or more customizations where a value is specified for a customization that you want to disable.",
        },
      ],
      [{ Action: "override", Arn: missing }, AwsInvalidInputError, notValid],
      [
        { Arn: first },
        AwsInvalidInputError,
        {
          kind: "invalid input",
          code: "MalformedXML",
          status: 400,
          message:
            "1 validation error detected: Value null at 'customizations.webAcl.action' failed to satisfy constraint: Member must not be null",
        },
      ],
    ] as const;
    for (const [WebAcl, Class, entry] of cases) {
      expectError(
        await failure(
          cloudfront.createDistributionTenant({
            DistributionId,
            Name: name("acl-refused"),
            Domains: [],
            Parameters: [{ Name: "origin", Value: "example.com" }],
            Enabled: false,
            Customizations: { WebAcl: WebAcl as never },
          }),
        ),
        Class,
        entry,
      );
      expectError(
        await failure(
          cloudfront.updateDistributionTenant({
            Id,
            IfMatch: created.ETag,
            Customizations: { WebAcl: WebAcl as never },
          }),
        ),
        Class,
        entry,
      );
      await sleep(500);
    }
  },
);

test(
  "ListDistributionTenantsByCustomization refuses a request with neither or both of WebACLArn and CertificateArn with InvalidArgument, answers no tenants for a web ACL or certificate that no tenant uses or that isn't an ARN, and refuses a Marker that it didn't give with EntityNotFound",
  { tags: ["cost"] },
  async () => {
    const certificate =
      "arn:aws:acm:us-east-1:123456789012:certificate/00000000-0000-0000-0000-000000000000";
    for (const filter of [
      {},
      { WebACLArn: first, CertificateArn: certificate },
    ]) {
      expectError(
        await failure(
          cloudfront.listDistributionTenantsByCustomization(filter),
        ),
        AwsInvalidInputError,
        {
          kind: "invalid input",
          code: "InvalidArgument",
          status: 400,
          message: "Exactly one customization filter must be set.",
        },
      );
    }
    for (const filter of [
      { WebACLArn: first.replace(/\/[0-9a-f]{8}-/, "/00000000-") },
      { WebACLArn: "nope" },
      { CertificateArn: certificate },
      { CertificateArn: "nope" },
    ]) {
      const page = await retrying(() =>
        cloudfront.listDistributionTenantsByCustomization(filter),
      );
      expect(page.DistributionTenantList ?? []).toEqual([]);
      expect(page.NextMarker).toBeUndefined();
    }
    expectError(
      await failure(
        cloudfront.listDistributionTenantsByCustomization({
          WebACLArn: first,
          Marker: "garbage",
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
  "ListDistributionTenantsByCustomization with MaxItems 1 answers one tenant and a NextMarker, and the pages that the markers give list each tenant of the web ACL once, the last without NextMarker, with the fields that ListDistributionTenants gives",
  { tags: ["cost"] },
  async () => {
    const ids: string[] = [];
    for (let i = 0; i < 2; i++) {
      const created = await tenant("acl-list", {
        DistributionId,
        Enabled: false,
        Customizations: { WebAcl: { Action: "override", Arn: second } },
      });
      ids.push(created.DistributionTenant!.Id);
    }
    const seen: string[] = [];
    let Marker: string | undefined;
    do {
      const page = await retrying(() =>
        cloudfront.listDistributionTenantsByCustomization({
          WebACLArn: second,
          MaxItems: 1,
          Marker,
        }),
      );
      expect(page.DistributionTenantList ?? []).toHaveLength(1);
      seen.push(...page.DistributionTenantList!.map((item) => item.Id));
      Marker = page.NextMarker;
    } while (Marker);
    for (const id of ids) expect(seen).toContain(id);
    expect(new Set(seen).size).toBe(seen.length);
    const byCustomization = (
      await retrying(() =>
        cloudfront.listDistributionTenantsByCustomization({
          WebACLArn: second,
        }),
      )
    ).DistributionTenantList!.find((item) => item.Id === ids[0]);
    const byDistribution = (
      await retrying(() =>
        cloudfront.listDistributionTenants({
          AssociationFilter: { DistributionId },
        }),
      )
    ).DistributionTenantList!.find((item) => item.Id === ids[0]);
    expect(byCustomization).toEqual(byDistribution);
  },
);
