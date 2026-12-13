import { afterAll, expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { name } from "../helpers.ts";
import { cloudfront, deleteLists, failure, listNames } from "./helpers.ts";

// The names that the tests send. None of the creates may make a list.
const sent: string[] = [];
const fresh = (label: string) => {
  const n = name(label);
  sent.push(n);
  return n;
};

afterAll(async () => {
  const made = (await listNames()).filter((n) => sent.includes(n));
  await deleteLists(made);
  expect(made).toEqual([]);
});

const invalidArgument = (message: string) => ({
  kind: "invalid input",
  code: "InvalidArgument",
  status: 400,
  message,
});

const malformed = (message: string) => ({
  kind: "invalid input",
  code: "MalformedXML",
  status: 400,
  message,
});

test("CreateAnycastIpList with an IpCount other than 3 or 21, such as 0, 5 or 20, is InvalidArgument 400 'The parameter Quantity Invalid quantity provided. The quantity of IPs in an AnycastIpList should be either 3 or 21.' and creates no list", async () => {
  for (const IpCount of [0, 5, 20]) {
    const error = await failure(() =>
      cloudfront.createAnycastIpList({ Name: fresh("aip-count"), IpCount }),
    );
    expect(error.message).toBe(
      "The parameter Quantity Invalid quantity provided. The quantity of IPs in an AnycastIpList should be either 3 or 21.",
    );
    expectError(
      error,
      AwsInvalidInputError,
      invalidArgument(
        "The parameter Quantity Invalid quantity provided. The quantity of IPs in an AnycastIpList should be either 3 or 21.",
      ),
    );
  }
});

test("CreateAnycastIpList with a Name that is empty, longer than 64 characters or has a character other than a-z, A-Z, 0-9, - and _, or without a Name, is InvalidArgument 400 'Name format is invalid' and creates no list", async () => {
  const names: Array<string | undefined> = [
    "",
    "a".repeat(65),
    "a b",
    "a.b",
    "a/b",
    undefined,
  ];
  for (const Name of names) {
    if (Name) sent.push(Name);
    const input = Name === undefined ? { IpCount: 3 } : { Name, IpCount: 3 };
    const error = await failure(() =>
      cloudfront.createAnycastIpList(input as never),
    );
    expect(error.message).toBe("Name format is invalid");
    expectError(
      error,
      AwsInvalidInputError,
      invalidArgument("Name format is invalid"),
    );
  }
});

test("CreateAnycastIpList without IpCount is MalformedXML 400 'Value null at 'ipCount' failed to satisfy constraint: Member must not be null'", async () => {
  const error = await failure(() =>
    cloudfront.createAnycastIpList({ Name: fresh("aip-nocount") } as never),
  );
  expectError(
    error,
    AwsInvalidInputError,
    malformed(
      "1 validation error detected: Value null at 'ipCount' failed to satisfy constraint: Member must not be null",
    ),
  );
});

test("CreateAnycastIpList with an IpAddressType other than ipv4, ipv6 and dualstack is MalformedXML 400", async () => {
  for (const IpAddressType of ["bogus", "IPV4", "dual-stack"]) {
    const error = await failure(() =>
      cloudfront.createAnycastIpList({
        Name: fresh("aip-type"),
        IpCount: 3,
        IpAddressType: IpAddressType as never,
      }),
    );
    expectError(
      error,
      AwsInvalidInputError,
      malformed(
        `1 validation error detected: Value '${IpAddressType}' at 'ipAddressType' failed to satisfy constraint: Member must satisfy enum value set: [ipv4, ipv6, dualstack]`,
      ),
    );
  }
});

test("CreateAnycastIpList with IpAddressType ipv6 and no IpamCidrConfigs is InvalidArgument 400 'The parameter ipAddressType invalid IPAddressType.', with IpCount 3 and 21", async () => {
  for (const IpCount of [3, 21]) {
    const error = await failure(() =>
      cloudfront.createAnycastIpList({
        Name: fresh("aip-ipv6"),
        IpCount,
        IpAddressType: "ipv6",
      }),
    );
    expect(error.message).toBe(
      "The parameter ipAddressType invalid IPAddressType.",
    );
    expectError(
      error,
      AwsInvalidInputError,
      invalidArgument("The parameter ipAddressType invalid IPAddressType."),
    );
  }
});

test("CreateAnycastIpList with an IpamCidrConfigs entry whose IpamPoolArn names another account's pool is InvalidArgument 400 'The parameter IpamCidrConfigs Invalid CIDR(s): {cidr}.'", async () => {
  const error = await failure(() =>
    cloudfront.createAnycastIpList({
      Name: fresh("aip-cidr"),
      IpCount: 3,
      IpamCidrConfigs: [
        {
          Cidr: "198.51.100.0/24",
          IpamPoolArn:
            "arn:aws:ec2::123456789012:ipam-pool/ipam-pool-0123456789abcdef0",
        },
      ],
    }),
  );
  expect(error.message).toBe(
    "The parameter IpamCidrConfigs Invalid CIDR(s): 198.51.100.0/24.",
  );
  expectError(
    error,
    AwsInvalidInputError,
    invalidArgument("The parameter IpamCidrConfigs Invalid CIDR(s): {cidr}."),
  );
});

test("CreateAnycastIpList with a tag key outside the tag pattern is MalformedXML 400, not InvalidTagging", async () => {
  const error = await failure(() =>
    cloudfront.createAnycastIpList({
      Name: fresh("aip-tag"),
      IpCount: 3,
      Tags: { Items: [{ Key: "a<b", Value: "x" }] },
    }),
  );
  expectError(
    error,
    AwsInvalidInputError,
    malformed(
      "1 validation error detected: Value 'a<b' at 'tags.items.1.member.key' failed to satisfy constraint: Member must satisfy regular expression pattern: ([\\p{L}\\p{Z}\\p{N}_.:/=+\\-@]*)",
    ),
  );
});
