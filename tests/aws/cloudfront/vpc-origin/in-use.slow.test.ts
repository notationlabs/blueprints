// A distribution whose origin names a VPC origin. Each instance and the
// distribution's deployments take minutes, so the file is slow.
import { afterAll, beforeAll, expect, test } from "vitest";
import {
  AwsPreconditionError,
  type GetVpcOriginOutput,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { name, sdk } from "../helpers.ts";
import {
  cloudfront,
  createNetwork,
  deleteNetwork,
  destroyVpcOrigin,
  ec2,
  endpoint,
  failure,
  type Network,
  unthrottled,
  untilDeployed,
} from "./helpers.ts";

// The managed cache policy CachingDisabled.
const CACHING_DISABLED = "4135ea2d-6df8-44a3-9df3-4b5a84be39ad";

let network: Network;
let vpcOriginId: string | undefined;
let distributionId: string | undefined;
let deployed: GetVpcOriginOutput;

beforeAll(async () => {
  network = await createNetwork(1);
  const created = await unthrottled(() =>
    cloudfront.createVpcOrigin({
      VpcOriginEndpointConfig: endpoint(network.instanceArns[0]!, "in-use"),
    }),
  );
  vpcOriginId = created.VpcOrigin!.Id;
  deployed = (await untilDeployed(vpcOriginId)).read;
  const instance = await ec2.describeInstances({
    InstanceIds: [network.instanceIds[0]!],
  });
  const domain = instance.Reservations![0]!.Instances![0]!.PrivateDnsName!;
  const distribution = await unthrottled(() =>
    sdk.createDistribution({
      DistributionConfig: {
        CallerReference: name("ref"),
        Comment: `bp-test vpc-origin ${name("dist")}`,
        Enabled: false,
        Origins: {
          Quantity: 1,
          Items: [
            {
              Id: "origin",
              DomainName: domain,
              VpcOriginConfig: { VpcOriginId: vpcOriginId },
            },
          ],
        },
        DefaultCacheBehavior: {
          TargetOriginId: "origin",
          ViewerProtocolPolicy: "allow-all",
          CachePolicyId: CACHING_DISABLED,
        },
      },
    }),
  );
  distributionId = distribution.Distribution!.Id!;
}, 1_800_000);

afterAll(async () => {
  if (distributionId) {
    const Id = distributionId;
    for (;;) {
      const read = await unthrottled(() => sdk.getDistribution({ Id }));
      if (read.Distribution!.Status === "Deployed") {
        await unthrottled(() =>
          sdk.deleteDistribution({ Id, IfMatch: read.ETag }),
        );
        break;
      }
      await new Promise((r) => setTimeout(r, 15_000));
    }
  }
  if (vpcOriginId) await destroyVpcOrigin(vpcOriginId);
  if (network) await deleteNetwork(network);
}, 3_600_000);

test(
  "while a distribution's origin names the VPC origin, UpdateVpcOrigin is CannotUpdateEntityWhileInUse 409 and DeleteVpcOrigin CannotDeleteEntityWhileInUse 409, also while the distribution is disabled",
  { tags: ["cost"] },
  async () => {
    const Id = vpcOriginId!;
    const config = deployed.VpcOrigin!.VpcOriginEndpointConfig!;
    const update = await failure(
      unthrottled(() =>
        cloudfront.updateVpcOrigin({
          Id,
          IfMatch: deployed.ETag!,
          VpcOriginEndpointConfig: { ...config, HTTPPort: 8080 },
        }),
      ),
    );
    console.log("update in use:", update.message);
    expectError(update, AwsPreconditionError, {
      kind: "refused",
      code: "CannotUpdateEntityWhileInUse",
      status: 409,
    });
    const remove = await failure(
      unthrottled(() =>
        cloudfront.deleteVpcOrigin({ Id, IfMatch: deployed.ETag! }),
      ),
    );
    console.log("delete in use:", remove.message);
    expectError(remove, AwsPreconditionError, {
      kind: "refused",
      code: "CannotDeleteEntityWhileInUse",
      status: 409,
    });
    const read = await unthrottled(() => cloudfront.getVpcOrigin({ Id }));
    expect(read.VpcOrigin!.VpcOriginEndpointConfig).toEqual(config);
  },
);
