import { expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { cloudfront, configs, failure, invalidArgument } from "./helpers.ts";

const create = configs();

test("SamplingRate 1 and 100 are accepted, and 0 and 101 are refused with InvalidArgument by CreateRealtimeLogConfig and UpdateRealtimeLogConfig", async () => {
  const { Name } = (await create({ SamplingRate: 1 })).RealtimeLogConfig!;
  const updated = await cloudfront.updateRealtimeLogConfig({
    Name,
    SamplingRate: 100,
  });
  expect(updated.RealtimeLogConfig!.SamplingRate).toBe(100);
  for (const SamplingRate of [0, 101]) {
    expectError(
      await failure(create({ SamplingRate })),
      AwsInvalidInputError,
      invalidArgument(
        "The parameter SamplingRate must be an integer greater than 0 and less than or equal to 100.",
      ),
    );
    expectError(
      await failure(cloudfront.updateRealtimeLogConfig({ Name, SamplingRate })),
      AwsInvalidInputError,
      invalidArgument("Invalid parameter received. SamplingRate"),
    );
  }
  const read = await cloudfront.getRealtimeLogConfig({ Name });
  expect(read.RealtimeLogConfig!.SamplingRate).toBe(100);
});
