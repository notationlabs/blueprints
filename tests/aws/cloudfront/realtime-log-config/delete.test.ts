import { expect, test } from "vitest";
import { AwsNotFoundError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { cloudfront, configs, failure } from "./helpers.ts";

const create = configs();

test("DeleteRealtimeLogConfig by Name or by ARN deletes the configuration at once, and its name can be used again at once", async () => {
  for (const by of ["Name", "ARN"] as const) {
    const created = (await create()).RealtimeLogConfig!;
    const { Name, ARN } = created;
    await cloudfront.deleteRealtimeLogConfig(
      by === "Name" ? { Name } : { ARN },
    );
    expectError(
      await failure(cloudfront.getRealtimeLogConfig({ Name })),
      AwsNotFoundError,
      { kind: "not found", code: "NoSuchRealtimeLogConfig", status: 404 },
    );
    const again = await create({ Name, SamplingRate: 6 });
    expect(again.RealtimeLogConfig!.ARN).toBe(ARN);
    expect(again.RealtimeLogConfig!.SamplingRate).toBe(6);
  }
});
