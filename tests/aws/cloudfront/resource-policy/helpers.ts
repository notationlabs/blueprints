import { afterAll, beforeAll } from "vitest";
import {
  cloudfront as vpcOrigins,
  createNetwork,
  deleteNetwork,
  destroyVpcOrigin,
  endpoint,
  type Network,
  untilDeployed,
} from "../vpc-origin/helpers.ts";

/** Names the origin's own account so a test never grants another account access. */
export function policy(
  arn: string,
  principal: unknown = { AWS: arn.split(":")[4] },
  statement: object = {},
): string {
  return JSON.stringify({
    Version: "2012-10-17",
    Statement: [
      {
        Effect: "Allow",
        Principal: principal,
        Action: "cloudfront:GetVpcOrigin",
        Resource: arn,
        ...statement,
      },
    ],
  });
}

/**
 * Registers a beforeAll that makes a network with one EC2 instance and a VPC
 * origin of it, and an afterAll that deletes them. Returns a function that
 * gives the VPC origin's Id and ARN once the beforeAll has run. When
 * `deployed` is set, the beforeAll waits until the VPC origin is deployed.
 * The instance is billed while it runs.
 */
export function vpcOrigin(options: { deployed: boolean }) {
  let network: Network | undefined;
  let origin: { Id: string; Arn: string; deploySeconds?: number } | undefined;
  beforeAll(async () => {
    network = await createNetwork(1);
    const created = await vpcOrigins.createVpcOrigin({
      VpcOriginEndpointConfig: endpoint(network.instanceArns[0]!, "rp"),
    });
    origin = { Id: created.VpcOrigin!.Id!, Arn: created.VpcOrigin!.Arn! };
    if (options.deployed) {
      origin.deploySeconds = (await untilDeployed(origin.Id)).seconds;
    }
  }, 3_600_000);
  afterAll(async () => {
    try {
      if (origin) await destroyVpcOrigin(origin.Id);
    } finally {
      if (network) await deleteNetwork(network);
    }
  }, 3_600_000);
  return () => {
    if (!origin) throw new Error("the VPC origin wasn't created");
    return origin;
  };
}

/** The blueprint's entry of a value that the calls refuse. */
export const invalidArgument = (message: string) => ({
  kind: "invalid input",
  code: "InvalidArgument",
  status: 400,
  message,
});

export {
  cloudfront,
  failure,
  retryThrottled as unthrottled,
} from "../helpers.ts";
