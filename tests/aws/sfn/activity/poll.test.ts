import { expect, test } from "vitest";
import { client, resources } from "../helpers.ts";

const { activity } = resources();

test("An empty poll ends without a task token or input", async () => {
  const { activityArn } = await activity();
  const began = Date.now();
  const result = await client.getActivityTask({
    activityArn,
    workerName: "idle-worker",
  });
  expect(Date.now() - began).toBeGreaterThan(50_000);
  expect(result).not.toHaveProperty("taskToken");
  expect(result).not.toHaveProperty("input");
});
