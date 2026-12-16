import {
  cloudfront,
  distributions,
  failure,
  minimalConfig,
  retryThrottled,
  waitDeployed,
} from "./helpers.ts";
import { expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsPreconditionError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";

const create = distributions();

const NOT_DISABLED = {
  kind: "refused",
  code: "DistributionNotDisabled",
  status: 409,
} as const;
const NOT_DISABLED_MESSAGE =
  "The distribution you are trying to delete has not been disabled.";

test(
  "DeleteDistribution of an enabled distribution answers DistributionNotDisabled 409, both while it is InProgress and once it is Deployed; a missing or wrong IfMatch is checked first",
  { timeout: 1_800_000 },
  async () => {
    const created = await create(minimalConfig({ Enabled: true }));
    const Id = created.Distribution!.Id;
    expect(created.Distribution!.Status).toBe("InProgress");

    const checks = async (ETag: string) => {
      const enabled = await failure(
        retryThrottled(() =>
          cloudfront.deleteDistribution({ Id, IfMatch: ETag }),
        ),
      );
      expectError(enabled, AwsPreconditionError, NOT_DISABLED);
      expect(enabled.message).toBe(NOT_DISABLED_MESSAGE);

      const missing = await failure(
        retryThrottled(() => cloudfront.deleteDistribution({ Id } as never)),
      );
      expectError(missing, AwsInvalidInputError, {
        kind: "invalid input",
        code: "InvalidIfMatchVersion",
        status: 400,
      });

      const wrong = await failure(
        retryThrottled(() =>
          cloudfront.deleteDistribution({ Id, IfMatch: "E2QWRUHAPOMQZL" }),
        ),
      );
      expectError(wrong, AwsPreconditionError, {
        kind: "refused",
        code: "PreconditionFailed",
        status: 412,
      });
    };

    await checks(created.ETag!);
    const start = Date.now();
    const answer = await waitDeployed(Id);
    const ms = Date.now() - start;
    console.log(`enabled distribution Deployed after ${ms / 1000}s`);
    expect(answer.Distribution!.DistributionConfig!.Enabled).toBe(true);
    await checks(answer.ETag!);
    // The distribution still exists.
    const read = await retryThrottled(() => cloudfront.getDistribution({ Id }));
    expect(read.Distribution!.Id).toBe(Id);
  },
);
