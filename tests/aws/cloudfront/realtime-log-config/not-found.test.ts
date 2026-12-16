import { test } from "vitest";
import { AwsNotFoundError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { accountId, cloudfront, configName, failure } from "./helpers.ts";

const notFound = {
  kind: "not found",
  code: "NoSuchRealtimeLogConfig",
  status: 404,
  message: "The specified real-time log configuration does not exist.",
};

test("GetRealtimeLogConfig, UpdateRealtimeLogConfig and DeleteRealtimeLogConfig of a missing configuration, by Name or by ARN, give NoSuchRealtimeLogConfig 404", async () => {
  // A name that no configuration has: it is never created.
  const Name = configName("rlc-missing");
  const ARN = `arn:aws:cloudfront::${await accountId()}:realtime-log-config/${Name}`;
  for (const id of [{ Name }, { ARN }]) {
    expectError(
      await failure(cloudfront.getRealtimeLogConfig(id)),
      AwsNotFoundError,
      notFound,
    );
    expectError(
      await failure(
        cloudfront.updateRealtimeLogConfig({ ...id, SamplingRate: 5 }),
      ),
      AwsNotFoundError,
      notFound,
    );
    expectError(
      await failure(cloudfront.deleteRealtimeLogConfig(id)),
      AwsNotFoundError,
      notFound,
    );
  }
});
