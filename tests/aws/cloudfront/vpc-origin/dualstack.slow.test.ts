import { afterAll, expect, test } from "vitest";
import {
  cloudfront,
  createNetwork,
  deleteNetwork,
  destroyVpcOrigin,
  endpoint,
  ec2,
  type Network,
  unthrottled,
  untilDeployed,
} from "./helpers.ts";

const MINUTES = 60_000;
let network: Network | undefined;
let originId: string | undefined;

afterAll(async () => {
  try {
    if (originId) await destroyVpcOrigin(originId);
  } finally {
    if (network) await deleteNetwork(network);
  }
}, 60 * MINUTES);

test(
  "a dualstack EC2 VPC origin deploys and can be updated to ipv4",
  { tags: ["cost"], timeout: 40 * MINUTES },
  async () => {
    network = await createNetwork(1, true);
    const { Reservations } = await ec2.describeInstances({
      InstanceIds: network.instanceIds,
    });
    expect(
      Reservations?.[0]?.Instances?.[0]?.NetworkInterfaces?.[0]
        ?.Ipv6Addresses?.[0]?.IsPrimaryIpv6,
    ).toBe(true);
    const config = endpoint(network.instanceArns[0]!, "dualstack");
    const created = await unthrottled(() =>
      cloudfront.createVpcOrigin({
        VpcOriginEndpointConfig: { ...config, IpAddressType: "dualstack" },
      }),
    );
    const Id = created.VpcOrigin!.Id!;
    originId = Id;
    expect(created.VpcOrigin!.VpcOriginEndpointConfig!.IpAddressType).toBe(
      "dualstack",
    );

    const { read: deployed } = await untilDeployed(Id);
    expect(deployed.VpcOrigin!.Status).toBe("Deployed");
    expect(deployed.VpcOrigin!.VpcOriginEndpointConfig!.IpAddressType).toBe(
      "dualstack",
    );

    const updated = await unthrottled(() =>
      cloudfront.updateVpcOrigin({
        Id,
        IfMatch: deployed.ETag!,
        VpcOriginEndpointConfig: { ...config, IpAddressType: "ipv4" },
      }),
    );
    expect(updated.VpcOrigin!.VpcOriginEndpointConfig!.IpAddressType).toBe(
      "ipv4",
    );

    const { read: redeployed } = await untilDeployed(Id);
    expect(redeployed.VpcOrigin!.Status).toBe("Deployed");
    expect(redeployed.VpcOrigin!.VpcOriginEndpointConfig!.IpAddressType).toBe(
      "ipv4",
    );
  },
);
