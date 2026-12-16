import { setTimeout as sleep } from "node:timers/promises";
import { ACM, paginateListCertificates } from "@aws-sdk/client-acm";
import { afterAll, beforeAll, expect, test } from "vitest";
import {
  AwsAlreadyExistsError,
  AwsInvalidInputError,
  AwsNotFoundError,
  AwsPreconditionError,
  type CreateDistributionTenantInput,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { connectionGroups } from "../connection-group/helpers.ts";
import { distributions } from "../distribution/helpers.ts";
import {
  cloudfront,
  credentials,
  deleteCertificate,
  domainName,
  failure,
  fixture,
  name,
  region,
  requiredParameter,
  retrying,
  selfHosted,
} from "./helpers.ts";

// A refused create can still leave a pending certificate in ACM. A failed
// request gives us no tenant ID to look up the certificate by.
const requestedDomains = new Set<string>();
const acm = new ACM({ region, credentials });
async function pendingCertificates() {
  const pending = new Map<string, string>();
  const pages = paginateListCertificates(
    { client: acm },
    {
      CertificateStatuses: ["PENDING_VALIDATION"],
      Includes: { keyTypes: ["RSA_2048", "EC_prime256v1", "RSA_4096"] },
    },
  );
  for await (const page of pages) {
    for (const item of page.CertificateSummaryList ?? []) {
      if (
        item.DomainName &&
        requestedDomains.has(item.DomainName) &&
        !item.InUse
      ) {
        pending.set(item.DomainName, item.CertificateArn!);
      }
    }
  }
  return pending;
}
afterAll(async () => {
  for (const arn of (await pendingCertificates()).values()) {
    await deleteCertificate(arn);
  }
});

// Vitest runs afterAll hooks in the reverse order of their registration, so
// the tenants are deleted before the groups and the standard distribution.
const standard = distributions();
const group = connectionGroups();
const { distribution, tenant, trackTenant } = fixture();
let DistributionId: string;

beforeAll(async () => {
  DistributionId = await distribution();
});

/** A CreateDistributionTenant request that succeeds, with `input` over it. */
function request(
  input: Partial<CreateDistributionTenantInput> = {},
): CreateDistributionTenantInput {
  const Domain = domainName("val");
  if (!("Domains" in input)) requestedDomains.add(Domain);
  return {
    DistributionId,
    Name: name("val"),
    Domains: [{ Domain }],
    ManagedCertificateRequest: selfHosted,
    Parameters: [{ Name: requiredParameter, Value: "example.com" }],
    Enabled: false,
    ...input,
  };
}

/**
 * Makes a CreateDistributionTenant that should be refused, and returns the
 * error. A tenant that the call creates all the same is deleted afterwards.
 */
async function refusal(input: Partial<CreateDistributionTenantInput>) {
  await sleep(500);
  return failure(
    retrying(async () => {
      const answer = await cloudfront.createDistributionTenant(request(input));
      trackTenant(answer.DistributionTenant!.Id);
      return answer;
    }),
  );
}

const invalid = (message: string) => ({
  kind: "invalid input",
  code: "InvalidArgument",
  status: 400,
  message,
});

const malformed = (member: string) => ({
  kind: "invalid input",
  code: "MalformedXML",
  status: 400,
  message: `1 validation error detected: Value null at '${member}' failed to satisfy constraint: Member must not be null`,
});

test(
  "CreateDistributionTenant accepts a Name of 3 and of 128 characters of letters, digits, - and ., and refuses one of 2 or 129 characters, one with _, a space or another character, one that begins with - or ends with ., one that begins with dt_, an empty one and a missing one with InvalidArgument 'Name format is invalid'",
  { tags: ["cost"] },
  async () => {
    const suffix = name("n").slice(3).replace(/-/g, "");
    for (const Name of [
      `a${suffix.slice(-1)}b`,
      `bp.${suffix}.x`,
      `bp-${suffix}`.padEnd(128, "x"),
    ]) {
      const created = await tenant("name", { DistributionId, Name });
      expect(created.DistributionTenant!.Name).toBe(Name);
    }
    for (const Name of [
      "ab",
      `bp-${suffix}`.padEnd(129, "x"),
      `bp_${suffix}`,
      `bp ${suffix}`,
      `bp-${suffix}é`,
      `-bp-${suffix}`,
      `bp-${suffix}.`,
      `dt_${suffix}`,
      "",
      undefined,
    ]) {
      expectError(
        await refusal({ Name: Name as string }),
        AwsInvalidInputError,
        invalid("Name format is invalid"),
      );
    }
  },
);

test(
  "CreateDistributionTenant rejects a duplicate name with EntityAlreadyExists but requests the managed certificate, and accepts a name that differs only in case",
  { tags: ["cost"] },
  async () => {
    const created = await tenant("dup", { DistributionId });
    const Name = created.DistributionTenant!.Name!;
    const Domain = domainName("dup-refused");
    requestedDomains.add(Domain);
    expectError(
      await refusal({ Name, Domains: [{ Domain }] }),
      AwsAlreadyExistsError,
      {
        kind: "already exists",
        code: "EntityAlreadyExists",
        status: 409,
        message:
          "A distribution tenant with the same name already exists in this AWS account.",
      },
    );
    let certificateArn: string | undefined;
    for (let i = 0; i < 10; i++) {
      certificateArn = (await pendingCertificates()).get(Domain);
      if (certificateArn) break;
      await sleep(2000);
    }
    expect(certificateArn).toBeTruthy();
    const { Certificate } = await acm.describeCertificate({
      CertificateArn: certificateArn,
    });
    expect(Certificate).toMatchObject({
      DomainName: Domain,
      ManagedBy: "CLOUDFRONT",
      Status: "PENDING_VALIDATION",
      InUseBy: [],
    });
    const upper = await tenant("dup", {
      DistributionId,
      Name: Name.toUpperCase(),
    });
    expect(upper.DistributionTenant!.Name).toBe(Name.toUpperCase());
  },
);

test(
  "CreateDistributionTenant and UpdateDistributionTenant refuse a DistributionId that no distribution has, an empty or a missing one with EntityNotFound, that of a standard distribution with InvalidArgument, and CreateDistributionTenant that of a disabled multi-tenant distribution with InvalidAssociation",
  { tags: ["cost"] },
  async () => {
    const notFound = {
      kind: "not found",
      code: "EntityNotFound",
      status: 404,
      message: "The specified distribution does not exist.",
    };
    const invalidType = invalid(
      "The specified distribution is an invalid type for the request.",
    );
    const other = (await standard()).Distribution!.Id;
    const disabled = await distribution({ Enabled: false });
    for (const id of ["E1234567890ABC", "", undefined]) {
      expectError(
        await refusal({ DistributionId: id as string }),
        AwsNotFoundError,
        notFound,
      );
    }
    expectError(
      await refusal({ DistributionId: other }),
      AwsInvalidInputError,
      invalidType,
    );
    expectError(
      await refusal({ DistributionId: disabled }),
      AwsPreconditionError,
      {
        kind: "refused",
        code: "InvalidAssociation",
        status: 409,
        message: "The specified multi-tenant distribution is disabled.",
      },
    );
    const created = await tenant("dist", { DistributionId, Enabled: false });
    const { Id } = created.DistributionTenant!;
    const IfMatch = created.ETag;
    expectError(
      await failure(
        cloudfront.updateDistributionTenant({
          Id,
          IfMatch,
          DistributionId: "E1234567890ABC",
        }),
      ),
      AwsNotFoundError,
      notFound,
    );
    expectError(
      await failure(
        cloudfront.updateDistributionTenant({
          Id,
          IfMatch,
          DistributionId: other,
        }),
      ),
      AwsInvalidInputError,
      invalidType,
    );
  },
);

test(
  "CreateDistributionTenant and UpdateDistributionTenant refuse a ConnectionGroupId that no group has with EntityNotFound and a disabled group with InvalidAssociation, and CreateDistributionTenant one that isn't a group ID with InvalidArgument",
  { tags: ["cost"] },
  async () => {
    const missing = "cg_2wjDZi3hD1ivOXf6rpZJOSNE1AB";
    const disabled = (await group("tenant-disabled", { Enabled: false }))
      .ConnectionGroup!.Id;
    const notFound = {
      kind: "not found",
      code: "EntityNotFound",
      status: 404,
      message: "The specified connection group does not exist.",
    };
    const isDisabled = {
      kind: "refused",
      code: "InvalidAssociation",
      status: 409,
      message: "The specified connection group is disabled.",
    };
    expectError(
      await refusal({ ConnectionGroupId: missing }),
      AwsNotFoundError,
      notFound,
    );
    expectError(
      await refusal({ ConnectionGroupId: "abc" }),
      AwsInvalidInputError,
      invalid("ConnectionGroupId format is invalid"),
    );
    expectError(
      await refusal({ ConnectionGroupId: disabled }),
      AwsPreconditionError,
      isDisabled,
    );
    const created = await tenant("group", { DistributionId, Enabled: false });
    const { Id } = created.DistributionTenant!;
    const IfMatch = created.ETag;
    expectError(
      await failure(
        cloudfront.updateDistributionTenant({
          Id,
          IfMatch,
          ConnectionGroupId: missing,
        }),
      ),
      AwsNotFoundError,
      notFound,
    );
    expectError(
      await failure(
        cloudfront.updateDistributionTenant({
          Id,
          IfMatch,
          ConnectionGroupId: disabled,
        }),
      ),
      AwsPreconditionError,
      isDisabled,
    );
  },
);

test(
  "CreateDistributionTenant refuses a request without Domains with MalformedXML, a domain that isn't a domain name or is a wildcard with InvalidArgument, a domain without a managed certificate request or a certificate with InvalidArgument, and a domain that doesn't point to CloudFront with a certificate whose token CloudFront hosts with InvalidArgument",
  { tags: ["cost"] },
  async () => {
    expectError(
      await refusal({ Domains: undefined }),
      AwsInvalidInputError,
      malformed("domains"),
    );
    expectError(
      await refusal({ Domains: [{ Domain: "not a domain" }] }),
      AwsInvalidInputError,
      invalid(
        "The provided Domain Name is not valid. Failed Domain Name correctnesss check.",
      ),
    );
    expectError(
      await refusal({ Domains: [{ Domain: `*.${domainName("wild")}` }] }),
      AwsInvalidInputError,
      invalid(
        "The provided Domain Name is not valid. No wildcard Domain Names are allowed.",
      ),
    );
    expectError(
      await refusal({ ManagedCertificateRequest: undefined }),
      AwsInvalidInputError,
      invalid("The request contains an invalid domain name."),
    );
    expectError(
      await refusal({
        ManagedCertificateRequest: { ValidationTokenHost: "cloudfront" },
      }),
      AwsInvalidInputError,
      invalid(
        "The provided Domain Name is not valid. Could not verify Domain Name ownership. It may not be pointing to a valid CloudFront resource.",
      ),
    );
  },
);

test(
  "CreateDistributionTenant accepts an empty Domains list without a certificate, lowercases domain names and removes duplicates",
  { tags: ["cost"] },
  async () => {
    const empty = await tenant("no-domains", {
      DistributionId,
      Domains: [],
      ManagedCertificateRequest: undefined,
      Enabled: false,
    });
    expect(empty.DistributionTenant!.Domains).toEqual([]);
    const lower = domainName("zz");
    const upper = domainName("aa").toUpperCase();
    const created = await tenant("domain-forms", {
      DistributionId,
      Domains: [{ Domain: lower }, { Domain: upper }, { Domain: lower }],
      Enabled: false,
    });
    expect(
      created
        .DistributionTenant!.Domains!.slice()
        .sort((a, b) => a.Domain!.localeCompare(b.Domain!)),
    ).toEqual([
      { Domain: upper.toLowerCase(), Status: "inactive", ServeOn: "any" },
      { Domain: lower, Status: "inactive", ServeOn: "any" },
    ]);
  },
);

test(
  "CreateDistributionTenant refuses Parameters without a parameter that the distribution requires or with a name twice with InvalidArgument, a parameter with an empty Value with MalformedXML, and takes a parameter that the distribution doesn't define, answering the parameters in alphabetical order",
  { tags: ["cost"] },
  async () => {
    const missing = invalid(
      "A parameter referenced in the multi-tenant distribution configuration is missing. Specify the parameter and try again.",
    );
    for (const Parameters of [undefined, []]) {
      expectError(await refusal({ Parameters }), AwsInvalidInputError, missing);
    }
    expectError(
      await refusal({
        Parameters: [
          { Name: requiredParameter, Value: "a.example.com" },
          { Name: requiredParameter, Value: "b.example.com" },
        ],
      }),
      AwsInvalidInputError,
      invalid(
        "The parameter list contains duplicate parameter keys. Delete the duplicates and try again.",
      ),
    );
    expectError(
      await refusal({ Parameters: [{ Name: requiredParameter, Value: "" }] }),
      AwsInvalidInputError,
      {
        kind: "invalid input",
        code: "MalformedXML",
        status: 400,
        message:
          "1 validation error detected: Value '' at 'parameters.1.member.value' failed to satisfy constraint: Member must have length greater than or equal to 1",
      },
    );
    const created = await tenant("undefined-param", {
      DistributionId,
      Parameters: [
        { Name: requiredParameter, Value: "example.com" },
        { Name: "aaa", Value: "x" },
      ],
      Enabled: false,
    });
    expect(created.DistributionTenant!.Parameters).toEqual([
      { Name: "aaa", Value: "x" },
      { Name: requiredParameter, Value: "example.com" },
    ]);
  },
);

test(
  "CreateDistributionTenant refuses GeoRestrictions without RestrictionType with MalformedXML, of type whitelist without Locations or of type none with Locations, and Locations that aren't upper-case country codes, with InvalidArgument, and keeps a location sent twice",
  { tags: ["cost"] },
  async () => {
    for (const GeoRestrictions of [
      { RestrictionType: "whitelist" as const },
      { RestrictionType: "none" as const, Locations: ["GB"] },
    ]) {
      expectError(
        await refusal({
          Customizations: { GeoRestrictions: GeoRestrictions as never },
        }),
        AwsInvalidInputError,
        invalid("Your request contains invalid Restriction parameters."),
      );
    }
    expectError(
      await refusal({
        Customizations: { GeoRestrictions: { Locations: ["GB"] } as never },
      }),
      AwsInvalidInputError,
      malformed("customizations.geoRestrictions.restrictionType"),
    );
    for (const Locations of [["XX"], ["gb", "FR"]]) {
      expectError(
        await refusal({
          Customizations: {
            GeoRestrictions: { RestrictionType: "whitelist", Locations },
          },
        }),
        AwsInvalidInputError,
        invalid("Your request contains one or more invalid location codes."),
      );
    }
    const created = await tenant("geo-twice", {
      DistributionId,
      Customizations: {
        GeoRestrictions: {
          RestrictionType: "whitelist",
          Locations: ["GB", "GB"],
        },
      },
      Enabled: false,
    });
    expect(created.DistributionTenant!.Customizations).toEqual({
      GeoRestrictions: {
        RestrictionType: "whitelist",
        Locations: ["GB", "GB"],
      },
    });
  },
);

test(
  "CreateDistributionTenant refuses a Certificate Arn that no certificate has or that isn't an ARN, a Certificate with a managed certificate request, a PrimaryDomainName that isn't one of the domains and a request without ValidationTokenHost",
  { tags: ["cost"] },
  async () => {
    const noCertificate = invalid(
      "The specified SSL certificate doesn't exist, isn't in us-east-1 region, isn't valid, or doesn't include a valid certificate chain.",
    );
    const missing =
      "arn:aws:acm:us-east-1:123456789012:certificate/00000000-0000-0000-0000-000000000000";
    for (const Arn of [missing, "nope"]) {
      expectError(
        await refusal({
          ManagedCertificateRequest: undefined,
          Customizations: { Certificate: { Arn } },
        }),
        AwsInvalidInputError,
        noCertificate,
      );
    }
    expectError(
      await refusal({ Customizations: { Certificate: { Arn: missing } } }),
      AwsInvalidInputError,
      invalid(
        "You can't activate the CloudFront managed ACM certificate and update a managed certificate request at the same time.",
      ),
    );
    expectError(
      await refusal({
        ManagedCertificateRequest: {
          ValidationTokenHost: "self-hosted",
          PrimaryDomainName: domainName("other"),
        },
      }),
      AwsInvalidInputError,
      invalid(
        "The specified Primary Domain Name is not valid. Either is is not part of the Domain Names of the Distribution Tenant or it is too long.",
      ),
    );
    expectError(
      await refusal({ ManagedCertificateRequest: {} as never }),
      AwsInvalidInputError,
      malformed("managedCertificateRequest.validationTokenHost"),
    );
  },
);

test(
  "CreateDistributionTenant refuses a tag key that begins with aws: and a tag key sent twice with InvalidTagging",
  { tags: ["cost"] },
  async () => {
    expectError(
      await refusal({ Tags: { Items: [{ Key: "aws:x", Value: "y" }] } }),
      AwsInvalidInputError,
      {
        kind: "invalid input",
        code: "InvalidTagging",
        status: 400,
        message: "Tag key cannot start with 'aws:'.",
      },
    );
    expectError(
      await refusal({
        Tags: {
          Items: [
            { Key: "k", Value: "1" },
            { Key: "k", Value: "2" },
          ],
        },
      }),
      AwsInvalidInputError,
      {
        kind: "invalid input",
        code: "InvalidTagging",
        status: 400,
        message: "Duplicate tag key: 'k'.",
      },
    );
  },
);
