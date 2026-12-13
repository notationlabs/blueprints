// The life of VPC origins of two EC2 instances, from create to delete. Each
// deployment takes minutes and the instances are billed while they run, so
// the tests share one network and run in order.
import { afterAll, beforeAll, expect, test } from "vitest";
import {
  AwsAlreadyExistsError,
  AwsInvalidInputError,
  AwsNotFoundError,
  AwsPreconditionError,
  type CreateVpcOriginOutput,
  type GetVpcOriginOutput,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { name } from "../helpers.ts";
import {
  cloudfront,
  createNetwork,
  deleteNetwork,
  destroyVpcOrigin,
  endpoint,
  failure,
  type Network,
  unthrottled,
  untilDeployed,
  withoutMetadata,
} from "./helpers.ts";

const COST = { tags: ["cost"] };
const MINUTES = 60_000;

let network: Network;
const ids: string[] = [];

// The first VPC origin, of instance A, which the tests change and delete.
let first: CreateVpcOriginOutput;
// A second VPC origin, of instance A too, with every member set.
let second: CreateVpcOriginOutput;
// A third, of instance B, with IpAddressType dualstack.
let third: CreateVpcOriginOutput;
let deployed: GetVpcOriginOutput;

beforeAll(async () => {
  network = await createNetwork(2);
}, 20 * MINUTES);

afterAll(async () => {
  for (const id of ids) {
    try {
      await destroyVpcOrigin(id);
    } catch (error) {
      console.error(`couldn't delete ${id}`, error);
    }
  }
  if (network) await deleteNetwork(network);
}, 60 * MINUTES);

const create = async (
  input: Parameters<typeof cloudfront.createVpcOrigin>[0],
) => {
  const created = await unthrottled(() => cloudfront.createVpcOrigin(input));
  ids.push(created.VpcOrigin!.Id!);
  return created;
};

const DEFAULT_SSL = { Quantity: 3, Items: ["TLSv1", "TLSv1.1", "TLSv1.2"] };

test(
  "CreateVpcOrigin answers the VPC origin with Status Deploying, an Id that starts with vo_, an Arn of the form arn:aws:cloudfront::{account}:vpcorigin/{Id}, a Location, and the defaults OriginSslProtocols TLSv1, TLSv1.1 and TLSv1.2 and IpAddressType ipv4; GetVpcOrigin answers the same at once",
  COST,
  async () => {
    const config = endpoint(network.instanceArns[0]!, "first");
    first = await create({
      VpcOriginEndpointConfig: config,
      Tags: {
        Items: [{ Key: "k", Value: "v" }, { Key: "keyonly" }],
      },
    });
    const origin = first.VpcOrigin!;
    expect(origin.Id).toMatch(/^vo_[A-Za-z0-9]+$/);
    expect(origin.Arn).toBe(
      `arn:aws:cloudfront::${origin.AccountId}:vpcorigin/${origin.Id}`,
    );
    expect(origin.Status).toBe("Deploying");
    expect(origin.VpcOriginEndpointConfig).toEqual({
      ...config,
      OriginSslProtocols: DEFAULT_SSL,
      IpAddressType: "ipv4",
    });
    expect(first.ETag).toBeTruthy();
    expect(first.Location).toBe(
      `https://cloudfront.amazonaws.com/2020-05-31/vpc-origin/${origin.Id}`,
    );
    const read = withoutMetadata(
      await unthrottled(() => cloudfront.getVpcOrigin({ Id: origin.Id! })),
    );
    expect(read).toEqual({ VpcOrigin: origin, ETag: first.ETag });
  },
);

test(
  "CreateVpcOrigin with the Name of another VPC origin of the account is EntityAlreadyExists 409 'Another vpc origin with the same name already exists within the aws account.', and one with another Name of the same instance is accepted",
  COST,
  async () => {
    const taken = first.VpcOrigin!.VpcOriginEndpointConfig!.Name;
    expectError(
      await failure(
        unthrottled(() =>
          cloudfront.createVpcOrigin({
            VpcOriginEndpointConfig: {
              ...endpoint(network.instanceArns[1]!),
              Name: taken,
            },
          }),
        ),
      ),
      AwsAlreadyExistsError,
      {
        kind: "already exists",
        code: "EntityAlreadyExists",
        status: 409,
        message:
          "Another vpc origin with the same name already exists within the aws account.",
      },
    );
    const config = {
      ...endpoint(network.instanceArns[0]!, "second"),
      HTTPPort: 8080,
      HTTPSPort: 8443,
      OriginProtocolPolicy: "https-only" as const,
      OriginSslProtocols: { Quantity: 1, Items: ["TLSv1.2" as const] },
      IpAddressType: "ipv4" as const,
    };
    second = await create({ VpcOriginEndpointConfig: config });
    expect(second.VpcOrigin!.VpcOriginEndpointConfig).toEqual(config);
  },
);

test(
  "while a VPC origin's Status is Deploying, UpdateVpcOrigin is IllegalUpdate 400 'The request failed because update is not allowed for this vpc origin' and DeleteVpcOrigin IllegalDelete 400 'The request failed because delete is not allowed for this vpc origin'",
  COST,
  async () => {
    const Id = first.VpcOrigin!.Id!;
    const config = first.VpcOrigin!.VpcOriginEndpointConfig!;
    expectError(
      await failure(
        unthrottled(() =>
          cloudfront.updateVpcOrigin({
            Id,
            IfMatch: first.ETag!,
            VpcOriginEndpointConfig: { ...config, HTTPPort: 8080 },
          }),
        ),
      ),
      AwsPreconditionError,
      {
        kind: "refused",
        code: "IllegalUpdate",
        status: 400,
        message:
          "The request failed because update is not allowed for this vpc origin",
      },
    );
    expectError(
      await failure(
        unthrottled(() =>
          cloudfront.deleteVpcOrigin({ Id, IfMatch: first.ETag! }),
        ),
      ),
      AwsPreconditionError,
      {
        kind: "refused",
        code: "IllegalDelete",
        status: 400,
        message:
          "The request failed because delete is not allowed for this vpc origin",
      },
    );
    const read = await unthrottled(() => cloudfront.getVpcOrigin({ Id }));
    expect(read.VpcOrigin!.Status).toBe("Deploying");
  },
);

test(
  "ListTagsForResource answers the Tags sent with CreateVpcOrigin, with Value '' for a tag sent without one, and TagResource and UntagResource change them",
  COST,
  async () => {
    const Resource = first.VpcOrigin!.Arn!;
    const tags = async () =>
      (
        await unthrottled(() => cloudfront.listTagsForResource({ Resource }))
      ).Tags!.Items!.sort((a, b) => a.Key!.localeCompare(b.Key!));
    expect(await tags()).toEqual([
      { Key: "k", Value: "v" },
      { Key: "keyonly", Value: "" },
    ]);
    await unthrottled(() =>
      cloudfront.tagResource({
        Resource,
        Tags: { Items: [{ Key: "added", Value: "a" }] },
      }),
    );
    await unthrottled(() =>
      cloudfront.untagResource({ Resource, TagKeys: { Items: ["k"] } }),
    );
    expect(await tags()).toEqual([
      { Key: "added", Value: "a" },
      { Key: "keyonly", Value: "" },
    ]);
  },
);

test(
  "a VPC origin of an instance with IpAddressType dualstack",
  COST,
  async () => {
    third = await create({
      VpcOriginEndpointConfig: {
        ...endpoint(network.instanceArns[1]!, "third"),
        IpAddressType: "dualstack",
      },
    });
    const { read, seconds } = await untilDeployed(third.VpcOrigin!.Id!);
    console.log("dualstack", seconds, JSON.stringify(withoutMetadata(read)));
    expect(read.VpcOrigin!.Status).toBe("Deployed");
  },
  40 * MINUTES,
);

test(
  "the VPC origin's Status becomes Deployed without a call, which changes its ETag and LastModifiedTime, so that the ETag that CreateVpcOrigin answered is refused with PreconditionFailed 412",
  COST,
  async () => {
    const Id = first.VpcOrigin!.Id!;
    const { read, seconds } = await untilDeployed(Id);
    console.log("create deployed after", seconds);
    deployed = read;
    expect(read.VpcOrigin!.Status).toBe("Deployed");
    expect(read.ETag).not.toBe(first.ETag);
    expect(read.VpcOrigin!.LastModifiedTime!.getTime()).toBeGreaterThan(
      first.VpcOrigin!.LastModifiedTime!.getTime(),
    );
    expect(read.VpcOrigin!.CreatedTime).toEqual(first.VpcOrigin!.CreatedTime);
    const precondition = {
      kind: "refused",
      code: "PreconditionFailed",
      status: 412,
      message:
        "The request failed because it didn't meet the preconditions in one or more request-header fields.",
    };
    expectError(
      await failure(
        unthrottled(() =>
          cloudfront.updateVpcOrigin({
            Id,
            IfMatch: first.ETag!,
            VpcOriginEndpointConfig: read.VpcOrigin!.VpcOriginEndpointConfig!,
          }),
        ),
      ),
      AwsPreconditionError,
      precondition,
    );
    expectError(
      await failure(
        unthrottled(() =>
          cloudfront.deleteVpcOrigin({ Id, IfMatch: first.ETag! }),
        ),
      ),
      AwsPreconditionError,
      precondition,
    );
  },
  40 * MINUTES,
);

test(
  "ListVpcOrigins with MaxItems 1 answers a page of one VPC origin and a NextMarker until the last page, and its entries carry Id, Arn, AccountId, Name, OriginEndpointArn, IpAddressType, Status, CreatedTime and LastModifiedTime",
  COST,
  async () => {
    const seen = new Map<string, unknown>();
    let Marker: string | undefined;
    for (;;) {
      const page = (
        await unthrottled(() =>
          cloudfront.listVpcOrigins({ MaxItems: 1, Marker }),
        )
      ).VpcOriginList!;
      expect(page.Quantity).toBeLessThanOrEqual(1);
      for (const item of page.Items ?? []) seen.set(item.Id!, item);
      if (!page.IsTruncated) {
        expect(page.NextMarker).toBeUndefined();
        break;
      }
      expect(page.NextMarker).toBeTruthy();
      Marker = page.NextMarker;
    }
    const origin = deployed.VpcOrigin!;
    expect(seen.get(origin.Id!)).toEqual({
      Id: origin.Id,
      Arn: origin.Arn,
      AccountId: origin.AccountId,
      Name: origin.VpcOriginEndpointConfig!.Name,
      OriginEndpointArn: origin.VpcOriginEndpointConfig!.Arn,
      IpAddressType: "ipv4",
      Status: "Deployed",
      CreatedTime: origin.CreatedTime,
      LastModifiedTime: origin.LastModifiedTime,
    });
    expect(seen.has(second.VpcOrigin!.Id!)).toBe(true);
  },
);

test(
  "UpdateVpcOrigin with an empty IfMatch is InvalidIfMatchVersion 400, and without VpcOriginEndpointConfig MalformedXML 400",
  COST,
  async () => {
    const Id = deployed.VpcOrigin!.Id!;
    expectError(
      await failure(
        unthrottled(() =>
          cloudfront.updateVpcOrigin({
            Id,
            IfMatch: "",
            VpcOriginEndpointConfig:
              deployed.VpcOrigin!.VpcOriginEndpointConfig!,
          }),
        ),
      ),
      AwsInvalidInputError,
      {
        kind: "invalid input",
        code: "InvalidIfMatchVersion",
        status: 400,
        message:
          "The If-Match version is missing or not valid for the resource.",
      },
    );
    expectError(
      await failure(
        unthrottled(() =>
          cloudfront.updateVpcOrigin({
            Id,
            IfMatch: deployed.ETag!,
          } as never),
        ),
      ),
      AwsInvalidInputError,
      {
        kind: "invalid input",
        code: "MalformedXML",
        status: 400,
        message:
          "1 validation error detected: Value null at 'vpcOriginEndpointConfig' failed to satisfy constraint: Member must not be null",
      },
    );
  },
);

test(
  "UpdateVpcOrigin refuses the values that CreateVpcOrigin refuses, with the same errors, and the Name of another VPC origin with EntityAlreadyExists 409, and leaves the VPC origin unchanged",
  COST,
  async () => {
    const Id = deployed.VpcOrigin!.Id!;
    const config = deployed.VpcOrigin!.VpcOriginEndpointConfig!;
    const refused = (change: Record<string, unknown>) =>
      failure(
        unthrottled(() =>
          cloudfront.updateVpcOrigin({
            Id,
            IfMatch: deployed.ETag!,
            VpcOriginEndpointConfig: { ...config, ...change } as never,
          }),
        ),
      );
    const invalid = (message: string) => ({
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
    const account = deployed.VpcOrigin!.AccountId!;
    const cases: [Record<string, unknown>, object][] = [
      [
        { Name: "" },
        invalid("The parameter VPC Origin Name is too small or empty."),
      ],
      [
        { Name: "n".repeat(65) },
        invalid("The parameter VPC Origin Name is too big."),
      ],
      [
        { Name: "has space" },
        invalid(
          "The parameter Name contains characters other than alphanumericals, dashes, and underscores.",
        ),
      ],
      [
        { HTTPPort: 22 },
        invalid("The parameter origin port is not within allowed range."),
      ],
      [
        { HTTPSPort: 65536 },
        invalid("The parameter origin port is not within allowed range."),
      ],
      [
        { OriginProtocolPolicy: "ftp" },
        malformed(
          "1 validation error detected: Value 'ftp' at 'vpcOriginEndpointConfig.originProtocolPolicy' failed to satisfy constraint: Member must satisfy enum value set: [https-only, http-only, match-viewer]",
        ),
      ],
      [
        { IpAddressType: "ipv6" },
        malformed(
          "1 validation error detected: Value 'ipv6' at 'vpcOriginEndpointConfig.ipAddressType' failed to satisfy constraint: Member must satisfy enum value set: [ipv4, dualstack]",
        ),
      ],
      [
        { OriginSslProtocols: { Quantity: 1, Items: ["TLSv9"] } },
        malformed(
          "1 validation error detected: Value '[TLSv9]' at 'vpcOriginEndpointConfig.originSslProtocols.items' failed to satisfy constraint: Member must satisfy constraint: [Member must satisfy enum value set: [SSLv3, TLSv1, TLSv1.1, TLSv1.2]]",
        ),
      ],
      [
        { OriginSslProtocols: { Quantity: 0, Items: [] } },
        invalid(
          "The parameter OriginSslProtocols is not valid! Should be one or more from SSLv3, TLSv1, TLSv1.1, and TLSv1.2.",
        ),
      ],
      [
        { OriginSslProtocols: { Quantity: 2, Items: ["TLSv1.2"] } },
        {
          kind: "invalid input",
          code: "InconsistentQuantities",
          status: 400,
          message:
            "The specified quantity of OriginSslProtocols (2) does not match the actual quantity supplied (1).",
        },
      ],
      [
        { Arn: "arn:aws:s3:::some-bucket" },
        invalid("The parameter VpcOriginEndpointConfig Arn Invalid Format."),
      ],
      [
        {
          Arn: `arn:aws:ec2:${network.instanceArns[0]!.split(":")[3]}:123456789012:instance/i-01234567`,
        },
        invalid(
          "The parameter VpcOriginEndpointConfig Arn contains a mismatched AWS account.",
        ),
      ],
      [
        {
          Arn: `arn:aws:ec2:${network.instanceArns[0]!.split(":")[3]}:${account}:instance/i-01234567`,
        },
        invalid(
          "The parameter VpcOriginEndpointConfig Arn InvalidInstanceID.NotFound.",
        ),
      ],
    ];
    for (const [change, entry] of cases) {
      const error = await refused(change);
      expectError(error, AwsInvalidInputError, entry as never);
    }
    expectError(
      await refused({ Name: second.VpcOrigin!.VpcOriginEndpointConfig!.Name }),
      AwsAlreadyExistsError,
      {
        kind: "already exists",
        code: "EntityAlreadyExists",
        status: 409,
        message:
          "Another vpc origin with the same name already exists within the aws account.",
      },
    );
    const read = withoutMetadata(
      await unthrottled(() => cloudfront.getVpcOrigin({ Id })),
    );
    expect(read).toEqual(withoutMetadata(deployed));
  },
);

test(
  "UpdateVpcOrigin changes each member of VpcOriginEndpointConfig, Arn included, answers the VPC origin with Status Deploying until it is Deployed again, and keeps its Id, Arn, AccountId and CreatedTime",
  COST,
  async () => {
    const before = deployed.VpcOrigin!;
    const config = {
      Name: name("renamed"),
      Arn: network.instanceArns[1]!,
      HTTPPort: 8080,
      HTTPSPort: 8443,
      OriginProtocolPolicy: "match-viewer" as const,
      OriginSslProtocols: {
        Quantity: 2,
        Items: ["TLSv1.1" as const, "TLSv1.2" as const],
      },
      IpAddressType: "ipv4" as const,
    };
    const updated = await unthrottled(() =>
      cloudfront.updateVpcOrigin({
        Id: before.Id!,
        IfMatch: deployed.ETag!,
        VpcOriginEndpointConfig: config,
      }),
    );
    expect(updated.VpcOrigin!.Status).toBe("Deploying");
    expect(updated.VpcOrigin!.VpcOriginEndpointConfig).toEqual(config);
    expect(updated.ETag).not.toBe(deployed.ETag);
    const { read, seconds } = await untilDeployed(before.Id!);
    console.log("update deployed after", seconds);
    deployed = read;
    expect(read.VpcOrigin).toEqual({
      ...before,
      Status: "Deployed",
      LastModifiedTime: read.VpcOrigin!.LastModifiedTime,
      VpcOriginEndpointConfig: config,
    });
  },
  40 * MINUTES,
);

test(
  "UpdateVpcOrigin that leaves out OriginSslProtocols and IpAddressType sets them back to TLSv1, TLSv1.1 and TLSv1.2 and ipv4",
  COST,
  async () => {
    const results: Record<string, unknown> = {};
    for (const origin of [
      deployed,
      await untilDeployed(third.VpcOrigin!.Id!).then((r) => r.read),
    ]) {
      const { OriginSslProtocols, IpAddressType, ...rest } =
        origin.VpcOrigin!.VpcOriginEndpointConfig!;
      const updated = await unthrottled(() =>
        cloudfront.updateVpcOrigin({
          Id: origin.VpcOrigin!.Id!,
          IfMatch: origin.ETag!,
          VpcOriginEndpointConfig: rest,
        }),
      );
      expect(updated.VpcOrigin!.VpcOriginEndpointConfig).toEqual({
        ...rest,
        OriginSslProtocols: DEFAULT_SSL,
        IpAddressType: "ipv4",
      });
      results[origin.VpcOrigin!.Id!] = { OriginSslProtocols, IpAddressType };
    }
    console.log("reset from", JSON.stringify(results));
    const { read } = await untilDeployed(deployed.VpcOrigin!.Id!);
    deployed = read;
    expect(read.VpcOrigin!.VpcOriginEndpointConfig!.OriginSslProtocols).toEqual(
      DEFAULT_SSL,
    );
  },
  40 * MINUTES,
);

test(
  "DeleteVpcOrigin answers the VPC origin with Status Deploying; GetVpcOrigin answers it with Status Deploying until it is gone, then EntityNotFound, and DeleteVpcOrigin and UpdateVpcOrigin of it then answer EntityNotFound 404",
  COST,
  async () => {
    const Id = deployed.VpcOrigin!.Id!;
    const removed = await unthrottled(() =>
      cloudfront.deleteVpcOrigin({ Id, IfMatch: deployed.ETag! }),
    );
    expect(removed.VpcOrigin!.Status).toBe("Deploying");
    expect(removed.VpcOrigin!.VpcOriginEndpointConfig).toEqual(
      deployed.VpcOrigin!.VpcOriginEndpointConfig,
    );
    expectError(
      await failure(
        unthrottled(() =>
          cloudfront.deleteVpcOrigin({ Id, IfMatch: removed.ETag! }),
        ),
      ),
      AwsPreconditionError,
      {
        kind: "refused",
        code: "IllegalDelete",
        status: 400,
        message:
          "The request failed because delete is not allowed for this vpc origin",
      },
    );
    const start = Date.now();
    const statuses = new Set<string>();
    for (;;) {
      try {
        const read = await unthrottled(() => cloudfront.getVpcOrigin({ Id }));
        statuses.add(read.VpcOrigin!.Status!);
      } catch (error) {
        expectError(error, AwsNotFoundError, {
          kind: "not found",
          code: "EntityNotFound",
          status: 404,
          message: "The specified vpc origin does not exist",
        });
        break;
      }
      await new Promise((r) => setTimeout(r, 15_000));
    }
    console.log("deleted after", Math.round((Date.now() - start) / 1000), [
      ...statuses,
    ]);
    expect([...statuses]).toEqual(["Deploying"]);
    const notFound = {
      kind: "not found",
      code: "EntityNotFound",
      status: 404,
      message: "The specified vpc origin does not exist",
    };
    expectError(
      await failure(
        unthrottled(() =>
          cloudfront.deleteVpcOrigin({ Id, IfMatch: removed.ETag! }),
        ),
      ),
      AwsNotFoundError,
      notFound,
    );
    expectError(
      await failure(
        unthrottled(() =>
          cloudfront.updateVpcOrigin({
            Id,
            IfMatch: removed.ETag!,
            VpcOriginEndpointConfig:
              deployed.VpcOrigin!.VpcOriginEndpointConfig!,
          }),
        ),
      ),
      AwsNotFoundError,
      notFound,
    );
  },
  40 * MINUTES,
);
