import { setTimeout as sleep } from "node:timers/promises";
import { expect, test } from "vitest";
import { AwsPreconditionError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  distributions,
  minimalConfig,
  waitDeployed,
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
  "once a cache behavior uses the function, both copies' Status becomes DEPLOYED and DeleteFunction is refused with FunctionInUse 409, while UpdateFunction and PublishFunction are accepted; once the behavior leaves the function out and the distribution is deployed, DeleteFunction is accepted",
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
    const associated = await watchStatus(
      Name,
      (development, live) => development === "DEPLOYED" && live === "DEPLOYED",
    );
    console.log("statuses after the association", associated);
    expect(associated.at(-1)![0]).toBe("DEPLOYED/DEPLOYED");

    const { ETag } = await cloudfront.describeFunction({ Name });
    const error = await failure(
      cloudfront.deleteFunction({ Name, IfMatch: ETag }),
    );
    console.log("delete of a function in use", error.message);
    expectError(error, AwsPreconditionError, {
      kind: "refused",
      code: "FunctionInUse",
      status: 409,
    });
    expect((await cloudfront.describeFunction({ Name })).ETag).toBe(ETag);

    const updated = await cloudfront.updateFunction({
      Name,
      IfMatch: ETag,
      FunctionConfig: { Comment: "changed", Runtime: "cloudfront-js-2.0" },
      FunctionCode: code("b"),
    });
    const published = await cloudfront.publishFunction({
      Name,
      IfMatch: updated.ETag,
    });
    console.log(
      "Status answered by the update and the publish",
      updated.FunctionSummary!.Status,
      published.FunctionSummary!.Status,
    );
    console.log(
      "statuses after the publish",
      await watchStatus(Name, (d, l) => d === "DEPLOYED" && l === "DEPLOYED"),
    );

    // The behavior leaves the function out.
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
    const right = await cloudfront
      .deleteFunction({ Name, IfMatch: updated.ETag })
      .then(
        () => "deleted",
        (e: { code?: string; message?: string }) => `${e.code} ${e.message}`,
      );
    console.log("delete right after the distribution's update", right);
    if (right === "deleted") return;

    const started = Date.now();
    await waitDeployed(Id);
    console.log(
      "seconds until the distribution was deployed",
      (Date.now() - started) / 1000,
    );
    const released = await watchStatus(
      Name,
      (d, l) => d !== "DEPLOYED" && l !== "DEPLOYED",
    );
    console.log("statuses after the distribution was deployed", released);
    expect(released.at(-1)![0]).toBe("UNASSOCIATED/UNASSOCIATED");
    await cloudfront.deleteFunction({ Name, IfMatch: updated.ETag });
  },
);
