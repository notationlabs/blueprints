import { setTimeout as sleep } from "node:timers/promises";
import { expect, test } from "vitest";
import { AwsPreconditionError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  cloudfront as distributionClient,
  distributions,
  minimalConfig,
  waitDeployed,
} from "../distribution/helpers.ts";
import { sdk } from "../helpers.ts";
import { cloudfront, code, failure, functions } from "./helpers.ts";

const fn = functions();
const distribution = distributions();

const functionInUse = {
  kind: "refused",
  code: "FunctionInUse",
  status: 409,
};

// The Status of each copy, read every 15 seconds until `done` says so or ten
// minutes pass. Returns each distinct pair of statuses, in order.
async function watchStatus(
  Name: string,
  done: (development: string, live: string) => boolean,
) {
  const seen: string[] = [];
  const start = Date.now();
  for (;;) {
    const development = (await cloudfront.describeFunction({ Name }))
      .FunctionSummary!.Status!;
    const live = (await cloudfront.describeFunction({ Name, Stage: "LIVE" }))
      .FunctionSummary!.Status!;
    const pair = `${development}/${live}`;
    if (seen.at(-1) !== pair) seen.push(pair);
    if (done(development, live) || Date.now() - start > 600_000) return seen;
    await sleep(15_000);
  }
}

test(
  "a distribution can't use an unpublished function; once a cache behavior uses the LIVE copy, Status becomes DEPLOYED and DeleteFunction is refused with FunctionInUse 409 until the behavior leaves the function out",
  { tags: ["cost"] },
  async () => {
    const created = await fn();
    const { Name } = created.FunctionSummary!;
    const FunctionARN = created.FunctionSummary!.FunctionMetadata!.FunctionARN;
    const FunctionAssociations = {
      Quantity: 1,
      Items: [{ FunctionARN, EventType: "viewer-request" as const }],
    };
    const config = minimalConfig();
    const withFunction = {
      ...config,
      DefaultCacheBehavior: {
        ...config.DefaultCacheBehavior,
        FunctionAssociations,
      },
    };

    // An unpublished function has no LIVE copy for a distribution to use.
    const unpublished = await failure(
      distributionClient.createDistribution({
        DistributionConfig: withFunction,
      }),
    );
    console.log("unpublished", unpublished.code, unpublished.message);

    await cloudfront.publishFunction({ Name, IfMatch: created.ETag });
    const { Distribution, ETag: distributionETag } =
      await distribution(withFunction);
    const statuses = await watchStatus(
      Name,
      (development, live) => development === "DEPLOYED" && live === "DEPLOYED",
    );
    console.log("statuses after association", statuses);
    expect(statuses.at(-1)).toBe("DEPLOYED/DEPLOYED");

    const { ETag } = await cloudfront.describeFunction({ Name });
    const error = await failure(
      cloudfront.deleteFunction({ Name, IfMatch: ETag }),
    );
    expectError(error, AwsPreconditionError, functionInUse);
    console.log("in use", error.message);
    expect((await cloudfront.describeFunction({ Name })).ETag).toBe(ETag);

    // An update and a publish of a function in use are accepted.
    const updated = await cloudfront.updateFunction({
      Name,
      IfMatch: ETag,
      FunctionConfig: { Comment: "changed", Runtime: "cloudfront-js-2.0" },
      FunctionCode: code("b"),
    });
    console.log("status after update", updated.FunctionSummary!.Status);
    const published = await cloudfront.publishFunction({
      Name,
      IfMatch: updated.ETag,
    });
    console.log("status after publish", published.FunctionSummary!.Status);
    console.log(
      "statuses after publish",
      await watchStatus(Name, (d, l) => d === "DEPLOYED" && l === "DEPLOYED"),
    );

    // Remove the association.
    const { Id } = Distribution!;
    const current = await sdk.getDistributionConfig({ Id });
    await sdk.updateDistribution({
      Id,
      IfMatch: current.ETag,
      DistributionConfig: {
        ...current.DistributionConfig!,
        DefaultCacheBehavior: {
          ...current.DistributionConfig!.DefaultCacheBehavior!,
          FunctionAssociations: { Quantity: 0, Items: [] },
        },
      },
    });
    void distributionETag;
    let deleted = false;
    try {
      await cloudfront.deleteFunction({ Name, IfMatch: updated.ETag });
      deleted = true;
      console.log("delete right after the update succeeded");
    } catch (e) {
      const right = e as { code?: string; message?: string };
      console.log("delete right after the update", right.code, right.message);
    }
    const started = Date.now();
    if (!deleted) {
      console.log(
        "statuses after removing",
        await watchStatus(Name, (d, l) => d !== "DEPLOYED" && l !== "DEPLOYED"),
        Date.now() - started,
      );
    }
    await waitDeployed(Id);
    if (!deleted)
      await cloudfront.deleteFunction({ Name, IfMatch: updated.ETag });
  },
);
