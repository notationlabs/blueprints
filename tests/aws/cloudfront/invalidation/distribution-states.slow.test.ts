import { setTimeout as sleep } from "node:timers/promises";
import { GetInvalidationCommand } from "@aws-sdk/client-cloudfront";
import { expect, test } from "vitest";
import { AwsNotFoundError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  cloudfront,
  destroyDistribution,
  failure,
  minimalConfig,
  waitDeployed,
} from "../distribution/helpers.ts";
import { name, sdk } from "../helpers.ts";

// Creates an invalidation of one path on the distribution and polls
// GetInvalidation and GetDistribution until the invalidation is Completed.
// Answers how long that took and every InProgressInvalidationBatches that
// GetDistribution answered meanwhile.
async function invalidateAndWait(DistributionId: string, path: string) {
  const start = Date.now();
  const created = await cloudfront.createInvalidation({
    DistributionId,
    InvalidationBatch: {
      CallerReference: name("inv"),
      Paths: { Quantity: 1, Items: [path] },
    },
  });
  expect(created.Invalidation.Status).toBe("InProgress");
  const batches: number[] = [];
  for (;;) {
    const [{ Invalidation }, { Distribution }] = await Promise.all([
      cloudfront.getInvalidation({
        DistributionId,
        Id: created.Invalidation.Id,
      }),
      sdk.getDistribution({ Id: DistributionId }),
    ]);
    batches.push(Distribution!.InProgressInvalidationBatches!);
    if (Invalidation.Status !== "InProgress") {
      expect(Invalidation.Status).toBe("Completed");
      break;
    }
    if (Date.now() - start > 900_000) throw new Error("not completed in 15m");
    await sleep(2_000);
  }
  const seconds = (Date.now() - start) / 1000;
  console.log(path, `Completed after ${seconds}s`, "batches", batches);
  return { Id: created.Invalidation.Id, seconds, batches };
}

// Sends GetInvalidation's request with another HTTP method, to find out if
// CloudFront has a call that deletes or cancels an invalidation.
async function sendWithMethod(
  method: string,
  DistributionId: string,
  Id: string,
) {
  const command = new GetInvalidationCommand({ DistributionId, Id });
  command.middlewareStack.add(
    (next) => async (args) => {
      (args.request as { method: string }).method = method;
      return next(args);
    },
    { step: "build" },
  );
  return sdk.send(command);
}

test(
  "an invalidation is accepted and Completes on an enabled distribution while it is InProgress and once Deployed, and on a disabled one while it is InProgress and once Deployed; it can't be deleted; after DeleteDistribution each call answers NoSuchDistribution 404",
  { timeout: 3_600_000 },
  async () => {
    const created = await cloudfront.createDistribution({
      DistributionConfig: minimalConfig({ Enabled: true }),
    });
    const DistributionId = created.Distribution!.Id;
    try {
      expect(created.Distribution!.Status).toBe("InProgress");
      const ids: string[] = [];

      // Enabled, InProgress.
      ids.push((await invalidateAndWait(DistributionId, "/enabled-new")).Id);
      expect(
        (await sdk.getDistribution({ Id: DistributionId })).Distribution!
          .Status,
      ).toBe("InProgress");

      // Enabled, Deployed.
      await waitDeployed(DistributionId);
      ids.push(
        (await invalidateAndWait(DistributionId, "/enabled-deployed")).Id,
      );

      // Disabled, InProgress.
      const { DistributionConfig, ETag } = await sdk.getDistributionConfig({
        Id: DistributionId,
      });
      await sdk.updateDistribution({
        Id: DistributionId,
        IfMatch: ETag,
        DistributionConfig: { ...DistributionConfig!, Enabled: false },
      });
      ids.push((await invalidateAndWait(DistributionId, "/disabled-new")).Id);

      // Disabled, Deployed.
      const deployed = await waitDeployed(DistributionId);
      expect(deployed.Distribution!.DistributionConfig!.Enabled).toBe(false);
      ids.push(
        (await invalidateAndWait(DistributionId, "/disabled-deployed")).Id,
      );

      // No method deletes an invalidation: DELETE, PUT and POST on its URL
      // answer InvalidAction 404, and the invalidation is still there.
      for (const method of ["DELETE", "PUT", "POST"]) {
        const error = await sendWithMethod(
          method,
          DistributionId,
          ids[0]!,
        ).then(
          () => undefined,
          (error: { name: string; $metadata?: { httpStatusCode?: number } }) =>
            error,
        );
        expect(error?.name, method).toBe("InvalidAction");
        expect(error?.$metadata?.httpStatusCode, method).toBe(404);
      }
      const listed = (
        await cloudfront.listInvalidations({ DistributionId })
      ).InvalidationList.Items!.map((item) => item.Id);
      expect(listed).toEqual([...ids].reverse());

      // Deleted.
      await cloudfront.deleteDistribution({
        Id: DistributionId,
        IfMatch: (await sdk.getDistribution({ Id: DistributionId })).ETag!,
      });
      const gone = {
        code: "NoSuchDistribution",
        status: 404,
        message: "The specified distribution does not exist.",
      };
      expectError(
        await failure(cloudfront.listInvalidations({ DistributionId })),
        AwsNotFoundError,
        gone,
      );
      expectError(
        await failure(
          cloudfront.getInvalidation({ DistributionId, Id: ids[0]! }),
        ),
        AwsNotFoundError,
        gone,
      );
      expectError(
        await failure(
          cloudfront.createInvalidation({
            DistributionId,
            InvalidationBatch: {
              CallerReference: name("inv"),
              Paths: { Quantity: 1, Items: ["/gone"] },
            },
          }),
        ),
        AwsNotFoundError,
        gone,
      );
    } finally {
      await destroyDistribution(DistributionId);
    }
  },
);
