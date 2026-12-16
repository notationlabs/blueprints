import { setTimeout as sleep } from "node:timers/promises";
import { expect, test } from "vitest";
import { AwsPreconditionError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  distributions,
  minimalConfig,
  retryThrottled,
} from "../distribution/helpers.ts";
import { sdk } from "../helpers.ts";
import { cloudfront, code, failure, functions } from "./helpers.ts";

const fn = functions();
const distribution = distributions();

// The Status of each copy, read every 15 seconds until `done` says so or
// fifteen minutes pass. Returns each distinct pair of statuses with the
// seconds after the start when it was first read.
async function watchStatus(
  Name: string,
  done: (development: string, live: string) => boolean,
) {
  const seen: [string, number][] = [];
  const start = Date.now();
  for (;;) {
    const development = (await cloudfront.describeFunction({ Name }))
      .FunctionSummary!.Status!;
    const live = (await cloudfront.describeFunction({ Name, Stage: "LIVE" }))
      .FunctionSummary!.Status!;
    const pair = `${development}/${live}`;
    if (seen.at(-1)?.[0] !== pair) {
      seen.push([pair, Math.round((Date.now() - start) / 1000)]);
    }
    if (done(development, live) || Date.now() - start > 900_000) return seen;
    await sleep(15_000);
  }
}

test(
  "once a cache behavior uses the published function, both copies' Status goes from IN_PROGRESS to DEPLOYED, DeleteFunction is refused with FunctionInUse 409, and UpdateFunction and PublishFunction are accepted; DeleteFunction is accepted as soon as UpdateDistribution leaves the function out",
  { tags: ["cost"], timeout: 3_600_000 },
  async () => {
    const created = await fn();
    const { Name } = created.FunctionSummary!;
    const FunctionARN = created.FunctionSummary!.FunctionMetadata!.FunctionARN;
    await cloudfront.publishFunction({ Name, IfMatch: created.ETag });

    const config = minimalConfig();
    const { Distribution } = await distribution({
      ...config,
      DefaultCacheBehavior: {
        ...config.DefaultCacheBehavior,
        FunctionAssociations: {
          Quantity: 1,
          Items: [{ FunctionARN, EventType: "viewer-request" }],
        },
      },
    });
    const { Id } = Distribution!;
    console.log("distribution", Id);
    const associated = await watchStatus(
      Name,
      (development, live) => development === "DEPLOYED" && live === "DEPLOYED",
    );
    console.log("statuses after the association", associated);
    // Deployment can finish between the two stage reads.
    expect(associated[0]![0]).toBe("IN_PROGRESS/IN_PROGRESS");
    expect(associated.at(-1)![0]).toBe("DEPLOYED/DEPLOYED");

    const { ETag } = await cloudfront.describeFunction({ Name });
    expectError(
      await failure(cloudfront.deleteFunction({ Name, IfMatch: ETag })),
      AwsPreconditionError,
      {
        kind: "refused",
        code: "FunctionInUse",
        status: 409,
        message: `Cannot delete function ${Name}, it is in use by 1 distributions`,
      },
    );
    expect((await cloudfront.describeFunction({ Name })).ETag).toBe(ETag);

    // UpdateFunction answers the DEVELOPMENT copy's Status, and
    // PublishFunction the LIVE copy's, which is deployed again.
    const updated = await cloudfront.updateFunction({
      Name,
      IfMatch: ETag,
      FunctionConfig: { Comment: "changed", Runtime: "cloudfront-js-2.0" },
      FunctionCode: code("b"),
    });
    expect(updated.FunctionSummary!.Status).toBe("DEPLOYED");
    const published = await cloudfront.publishFunction({
      Name,
      IfMatch: updated.ETag,
    });
    expect(published.FunctionSummary!.Status).toBe("IN_PROGRESS");
    const republished = await watchStatus(
      Name,
      (d, l) => d === "DEPLOYED" && l === "DEPLOYED",
    );
    console.log("statuses after the publish", republished);
    expect(republished.at(-1)![0]).toBe("DEPLOYED/DEPLOYED");

    // The behavior leaves the function out.
    const current = await retryThrottled(() =>
      sdk.getDistributionConfig({ Id }),
    );
    const removed = await cloudfront.updateDistribution({
      Id,
      IfMatch: current.ETag!,
      DistributionConfig: {
        ...current.DistributionConfig!,
        DefaultCacheBehavior: {
          ...current.DistributionConfig!.DefaultCacheBehavior!,
          FunctionAssociations: { Quantity: 0, Items: [] },
        },
      } as never,
    });
    expect(
      removed.Distribution!.DistributionConfig!.DefaultCacheBehavior!
        .FunctionAssociations!.Quantity,
    ).toBe(0);
    await cloudfront.deleteFunction({ Name, IfMatch: updated.ETag });
  },
);
