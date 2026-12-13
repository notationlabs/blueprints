// CreateVpcOrigin checks its input before it looks for the origin that Arn
// names. These tests name an instance that doesn't exist, so that a request
// whose other values are valid is refused with InvalidInstanceID.NotFound and
// creates nothing.
import { beforeAll, expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsPermissionError,
  type CreateVpcOriginInput,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  accountId,
  cloudfront,
  failure,
  networkRegion,
  unthrottled,
} from "./helpers.ts";

let account: string;
let missingInstance: string;
beforeAll(async () => {
  account = await accountId();
  missingInstance = `arn:aws:ec2:${networkRegion}:${account}:instance/i-01234567`;
});

const config = (change: Record<string, unknown> = {}) => ({
  Name: "bp-validation",
  Arn: missingInstance,
  HTTPPort: 80,
  HTTPSPort: 443,
  OriginProtocolPolicy: "http-only",
  ...change,
});

// The error of a CreateVpcOrigin with the base config changed by `change`.
const refused = (
  change: Record<string, unknown>,
  extra: Partial<CreateVpcOriginInput> = {},
) =>
  failure(
    unthrottled(() =>
      cloudfront.createVpcOrigin({
        VpcOriginEndpointConfig: config(change) as never,
        ...extra,
      }),
    ),
  );

const instanceNotFound = {
  kind: "invalid input",
  code: "InvalidArgument",
  status: 400,
  message:
    "The parameter VpcOriginEndpointConfig Arn InvalidInstanceID.NotFound.",
} as const;
const invalidArgument = (message: string) =>
  ({
    kind: "invalid input",
    code: "InvalidArgument",
    status: 400,
    message,
  }) as const;
const malformed = (message: string) =>
  ({
    kind: "invalid input",
    code: "MalformedXML",
    status: 400,
    message,
  }) as const;

test("an Arn of an instance of the account that doesn't exist is InvalidArgument 'The parameter VpcOriginEndpointConfig Arn InvalidInstanceID.NotFound.'", async () => {
  expectError(await refused({}), AwsInvalidInputError, instanceNotFound);
});

test("a Name of 1 to 64 letters, digits, dashes and underscores is accepted; a longer one is 'The parameter VPC Origin Name is too big.', an empty one 'The parameter VPC Origin Name is too small or empty.', and one with another character 'The parameter Name contains characters other than alphanumericals, dashes, and underscores.'", async () => {
  expectError(
    await refused({ Name: "a" }),
    AwsInvalidInputError,
    instanceNotFound,
  );
  expectError(
    await refused({ Name: "A-z_9".padEnd(64, "x") }),
    AwsInvalidInputError,
    instanceNotFound,
  );
  expectError(
    await refused({ Name: "n".repeat(65) }),
    AwsInvalidInputError,
    invalidArgument("The parameter VPC Origin Name is too big."),
  );
  expectError(
    await refused({ Name: "" }),
    AwsInvalidInputError,
    invalidArgument("The parameter VPC Origin Name is too small or empty."),
  );
  for (const Name of ["has space", "a.b", "a/b", "naïve"]) {
    expectError(
      await refused({ Name }),
      AwsInvalidInputError,
      invalidArgument(
        "The parameter Name contains characters other than alphanumericals, dashes, and underscores.",
      ),
    );
  }
});

test("HTTPPort and HTTPSPort take 80, 443 and 1024 to 65535; another port is InvalidArgument 'The parameter origin port is not within allowed range.'", async () => {
  for (const port of [80, 443, 1024, 65535]) {
    expectError(
      await refused({ HTTPPort: port }),
      AwsInvalidInputError,
      instanceNotFound,
    );
    expectError(
      await refused({ HTTPSPort: port }),
      AwsInvalidInputError,
      instanceNotFound,
    );
  }
  for (const port of [-1, 0, 1, 22, 1023, 65536]) {
    for (const member of ["HTTPPort", "HTTPSPort"]) {
      expectError(
        await refused({ [member]: port }),
        AwsInvalidInputError,
        invalidArgument(
          "The parameter origin port is not within allowed range.",
        ),
      );
    }
  }
});

test("an OriginProtocolPolicy or IpAddressType outside its enum, or an OriginSslProtocols item outside SSLv3, TLSv1, TLSv1.1 and TLSv1.2, is MalformedXML '1 validation error detected: ...'", async () => {
  expectError(
    await refused({ OriginProtocolPolicy: "ftp" }),
    AwsInvalidInputError,
    malformed(
      "1 validation error detected: Value 'ftp' at 'vpcOriginEndpointConfig.originProtocolPolicy' failed to satisfy constraint: Member must satisfy enum value set: [https-only, http-only, match-viewer]",
    ),
  );
  expectError(
    await refused({ IpAddressType: "ipv6" }),
    AwsInvalidInputError,
    malformed(
      "1 validation error detected: Value 'ipv6' at 'vpcOriginEndpointConfig.ipAddressType' failed to satisfy constraint: Member must satisfy enum value set: [ipv4, dualstack]",
    ),
  );
  expectError(
    await refused({ OriginSslProtocols: { Quantity: 1, Items: ["TLSv9"] } }),
    AwsInvalidInputError,
    malformed(
      "1 validation error detected: Value '[TLSv9]' at 'vpcOriginEndpointConfig.originSslProtocols.items' failed to satisfy constraint: Member must satisfy constraint: [Member must satisfy enum value set: [SSLv3, TLSv1, TLSv1.1, TLSv1.2]]",
    ),
  );
});

test("OriginSslProtocols takes SSLv3 and a repeated item; no items is InvalidArgument, and a Quantity that isn't the number of Items InconsistentQuantities", async () => {
  expectError(
    await refused({ OriginSslProtocols: { Quantity: 1, Items: ["SSLv3"] } }),
    AwsInvalidInputError,
    instanceNotFound,
  );
  expectError(
    await refused({
      OriginSslProtocols: { Quantity: 2, Items: ["TLSv1.2", "TLSv1.2"] },
    }),
    AwsInvalidInputError,
    instanceNotFound,
  );
  expectError(
    await refused({ OriginSslProtocols: { Quantity: 0, Items: [] } }),
    AwsInvalidInputError,
    invalidArgument(
      "The parameter OriginSslProtocols is not valid! Should be one or more from SSLv3, TLSv1, TLSv1.1, and TLSv1.2.",
    ),
  );
  expectError(
    await refused({ OriginSslProtocols: { Quantity: 2, Items: ["TLSv1.2"] } }),
    AwsInvalidInputError,
    {
      kind: "invalid input",
      code: "InconsistentQuantities",
      status: 400,
      message:
        "The specified quantity of OriginSslProtocols (2) does not match the actual quantity supplied (1).",
    },
  );
});

test("CreateVpcOrigin without VpcOriginEndpointConfig or one of its required members is MalformedXML \"1 validation error detected: Value null at '{member}' failed to satisfy constraint: Member must not be null\"", async () => {
  const nullAt = (member: string) =>
    malformed(
      `1 validation error detected: Value null at '${member}' failed to satisfy constraint: Member must not be null`,
    );
  expectError(
    await failure(unthrottled(() => cloudfront.createVpcOrigin({} as never))),
    AwsInvalidInputError,
    nullAt("vpcOriginEndpointConfig"),
  );
  for (const [member, path] of [
    ["Name", "vpcOriginEndpointConfig.name"],
    ["Arn", "vpcOriginEndpointConfig.arn"],
    ["HTTPPort", "vpcOriginEndpointConfig.hTTPPort"],
    ["HTTPSPort", "vpcOriginEndpointConfig.hTTPSPort"],
    ["OriginProtocolPolicy", "vpcOriginEndpointConfig.originProtocolPolicy"],
  ] as const) {
    expectError(
      await refused({ [member]: undefined }),
      AwsInvalidInputError,
      nullAt(path),
    );
  }
});

test("an Arn of another account is InvalidArgument 'The parameter VpcOriginEndpointConfig Arn contains a mismatched AWS account.'", async () => {
  expectError(
    await refused({
      Arn: `arn:aws:ec2:${networkRegion}:123456789012:instance/i-01234567`,
    }),
    AwsInvalidInputError,
    invalidArgument(
      "The parameter VpcOriginEndpointConfig Arn contains a mismatched AWS account.",
    ),
  );
});

test("an Arn that isn't of an instance, an Application Load Balancer or a Network Load Balancer is InvalidArgument 'The parameter VpcOriginEndpointConfig Arn Invalid Format.'; a load balancer that doesn't exist 'The parameter VpcOriginEndpointConfig Arn LoadBalancerNotFound.'", async () => {
  const format = invalidArgument(
    "The parameter VpcOriginEndpointConfig Arn Invalid Format.",
  );
  expectError(
    await refused({ Arn: "not-an-arn" }),
    AwsInvalidInputError,
    format,
  );
  expectError(
    await refused({ Arn: "arn:aws:s3:::some-bucket" }),
    AwsInvalidInputError,
    format,
  );
  const lb = (kind: string) =>
    `arn:aws:elasticloadbalancing:${networkRegion}:${account}:loadbalancer/${kind}/nope/0123456789abcdef`;
  expectError(await refused({ Arn: lb("gwy") }), AwsInvalidInputError, format);
  for (const kind of ["app", "net"]) {
    expectError(
      await refused({ Arn: lb(kind) }),
      AwsInvalidInputError,
      invalidArgument(
        "The parameter VpcOriginEndpointConfig Arn LoadBalancerNotFound.",
      ),
    );
  }
});

test("an Arn in a region where the caller's EC2 actions are denied, by the account's service control policy, is AccessDenied 403 'Access Denied.'", async () => {
  const error = await refused({
    Arn: `arn:aws:ec2:us-east-1:${account}:instance/i-01234567`,
  });
  expectError(error, AwsPermissionError, {
    kind: "permission",
    code: "AccessDenied",
    status: 403,
    message: "Access Denied.",
  });
});

test("a tag key that starts with aws: is InvalidTagging \"Tag key cannot start with 'aws:'.\", more than 50 tags 'Too many tags.', and a key of more than 128 characters or with a character outside letters, digits, spaces and _.:/=+-@ MalformedXML", async () => {
  const tags = (Items: { Key: string; Value?: string }[]) => ({
    Tags: { Items },
  });
  expectError(
    await refused({}, tags([{ Key: "aws:x", Value: "v" }])),
    AwsInvalidInputError,
    {
      kind: "invalid input",
      code: "InvalidTagging",
      status: 400,
      message: "Tag key cannot start with 'aws:'.",
    },
  );
  expectError(
    await refused(
      {},
      tags(
        Array.from({ length: 51 }, (_, i) => ({ Key: `k${i}`, Value: "v" })),
      ),
    ),
    AwsInvalidInputError,
    {
      kind: "invalid input",
      code: "InvalidTagging",
      status: 400,
      message: "Too many tags.",
    },
  );
  expectError(
    await refused(
      {},
      tags(
        Array.from({ length: 50 }, (_, i) => ({ Key: `k${i}`, Value: "v" })),
      ),
    ),
    AwsInvalidInputError,
    instanceNotFound,
  );
  const long = await refused({}, tags([{ Key: "k".repeat(129), Value: "v" }]));
  expect(long.code).toBe("MalformedXML");
  expect(long.message).toContain(
    "Member must have length less than or equal to 128",
  );
  const char = await refused({}, tags([{ Key: "a#b", Value: "v" }]));
  expect(char.code).toBe("MalformedXML");
  expect(char.message).toContain(
    "Member must satisfy regular expression pattern",
  );
});
