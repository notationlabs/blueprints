import { expect, test } from "vitest";
import {
  AwsNotFoundError,
  AwsPreconditionError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  cloudfront,
  destroyDistribution,
  failure,
  minimalConfig,
  retryThrottled,
  waitDeployed,
} from "./helpers.ts";

test(
  "a distribution created disabled is InProgress, DeleteDistribution refuses it with DistributionNotDisabled 409 until it is Deployed some minutes later, and then deletes it at once",
  { timeout: 1_800_000 },
  async () => {
    const created = await retryThrottled(() =>
      cloudfront.createDistribution({ DistributionConfig: minimalConfig() }),
    );
    const Id = created.Distribution!.Id;
    const start = Date.now();
    try {
      expect(created.Distribution!.Status).toBe("InProgress");
      expect(created.Distribution!.DistributionConfig!.Enabled).toBe(false);
      const early = await failure(
        cloudfront.deleteDistribution({ Id, IfMatch: created.ETag }),
      );
      expectError(early, AwsPreconditionError, {
        code: "DistributionNotDisabled",
        status: 409,
        message:
          "The distribution you are trying to delete has not been disabled.",
      });
      const deployed = await waitDeployed(Id);
      console.log(`Deployed after ${(Date.now() - start) / 1000}s`);
      await cloudfront.deleteDistribution({ Id, IfMatch: deployed.ETag! });
      const gone = await failure(cloudfront.getDistribution({ Id }));
      expectError(gone, AwsNotFoundError, {
        code: "NoSuchDistribution",
        status: 404,
        message: "The specified distribution does not exist.",
      });
    } finally {
      await destroyDistribution(Id);
    }
  },
);
