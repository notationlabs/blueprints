import { setTimeout as sleep } from "node:timers/promises";
import { afterAll, beforeAll } from "vitest";
import {
  AwsError,
  AwsNetworkError,
  CloudFront,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { credentials, region } from "../helpers.ts";
import {
  cloudfront as vpcOrigins,
  createNetwork,
  deleteNetwork,
  destroyVpcOrigin,
  endpoint,
  type Network,
  untilDeployed,
} from "../vpc-origin/helpers.ts";

export const cloudfront = new CloudFront({ region, credentials });

/**
 * The account of the organization's management account, which exists, so that
 * a policy can name it as a principal. CloudFront refuses a principal that
 * doesn't exist.
 */
export const OTHER_ACCOUNT = "479051611438";

/** A policy that lets `principal` use the VPC origin `arn` in a distribution. */
export function policy(
  arn: string,
  principal: unknown = { AWS: OTHER_ACCOUNT },
  statement: object = {},
): string {
  return JSON.stringify({
    Version: "2012-10-17",
    Statement: [
      {
        Effect: "Allow",
        Principal: principal,
        Action: "cloudfront:CreateDistribution",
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
    if (origin) await destroyVpcOrigin(origin.Id);
    if (network) await deleteNetwork(network);
  }, 3_600_000);
  return () => {
    if (!origin) throw new Error("the VPC origin wasn't created");
    return origin;
  };
}

/**
 * Makes the call that `call` starts, again while CloudFront answers
 * Throttling. The lanes that test CloudFront at the same time share the
 * account's rate limits.
 */
export async function unthrottled<T>(call: () => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await call();
    } catch (error) {
      const code =
        (error as { code?: string }).code ?? (error as { name?: string }).name;
      if (code !== "Throttling" || attempt >= 20) throw error;
      await sleep(2000 + Math.random() * 3000);
    }
  }
}

// Awaits a call that must fail and returns the error that AWS answered with,
// as the call threw it. Throws any other error, and fails when the call
// succeeds. Calls again while CloudFront answers Throttling.
export async function failure(call: () => Promise<unknown>): Promise<AwsError> {
  try {
    await unthrottled(call);
  } catch (error) {
    if (error instanceof AwsError && !(error instanceof AwsNetworkError)) {
      return error;
    }
    throw error;
  }
  throw new Error("expected the call to fail, but it succeeded");
}

/** The blueprint's entry of a value that the calls refuse. */
export const invalidArgument = (message: string) => ({
  kind: "invalid input",
  code: "InvalidArgument",
  status: 400,
  message,
});
