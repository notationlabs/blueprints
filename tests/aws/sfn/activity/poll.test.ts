import { SFN } from "@aws-sdk/client-sfn";
import { expect, test } from "vitest";
import { region, resources } from "../helpers.ts";
import { captureBody } from "../wire.ts";

const { activity } = resources();

test("An empty poll ends without a task token or input", async () => {
  const { activityArn } = await activity();
  const sdk = new SFN({ region });
  const body = captureBody(sdk);
  try {
    const began = Date.now();
    const result = await sdk.getActivityTask(
      {
        activityArn,
        workerName: "idle-worker",
      },
      { requestTimeout: 75_000 },
    );
    expect(Date.now() - began).toBeGreaterThan(50_000);
    for (const reply of [body(), result]) {
      expect(reply).not.toHaveProperty("taskToken");
      expect(reply).not.toHaveProperty("input");
    }
  } finally {
    sdk.destroy();
  }
});
