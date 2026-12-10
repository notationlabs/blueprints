import { setTimeout as sleep } from "node:timers/promises";
import { afterAll, beforeAll, expect, test } from "vitest";
import { call } from "../guard.ts";
import {
  accountId,
  createApplication,
  deleteTestImage,
  getApplication,
  pushTestImage,
  removeCreated,
  type TestImage,
} from "./helpers.ts";

// Whether a full_auto rollout always ends by itself. The rollout waits for
// healthy instances of the new version, so the test makes an instance of the
// new version fail: it deletes the new image once the rollout has started.
// The read of a rollout is a call of Wrangler's client that Cloudflare's API
// model doesn't list.

let current: TestImage;
let target: TestImage | undefined;

beforeAll(async () => {
  current = await pushTestImage("rs-current");
  target = await pushTestImage("rs-target");
});
afterAll(removeCreated);
afterAll(async () => {
  if (current) await deleteTestImage(current);
  if (target) await deleteTestImage(target);
});

const ROLLOUTS =
  "/accounts/{account_id}/containers/applications/{application_id}/rollouts";

type Rollout = {
  id: string;
  status: string;
  steps: { status: string; reason?: string }[];
};

test("a full_auto rollout whose new instance fails stays progressing, with active_rollout_id, for 10 minutes", async () => {
  const made = await createApplication("rs-stuck", current.image, {
    instances: 1,
    max_instances: 1,
  });
  // Gives the instance of the current version time to start.
  await sleep(45_000);
  const path = { account_id: accountId, application_id: made.id };
  const { result: rollout } = await call<{ result: Rollout }>(
    `POST ${ROLLOUTS}`,
    {
      path,
      body: {
        description: "bp",
        strategy: "rolling",
        kind: "full_auto",
        step_percentage: 100,
        target_configuration: { image: target!.image },
      },
    },
  );
  const started = Date.now();
  await deleteTestImage(target!);
  target = undefined;
  const reasons = new Set<string>();
  while (Date.now() - started < 600_000) {
    const application = await getApplication(made.id);
    expect(application).toMatchObject({
      active_rollout_id: rollout.id,
      version: 1,
      configuration: { image: current.image },
    });
    const { result: read } = await call<{ result: Rollout }>(
      `GET ${ROLLOUTS}/{rollout_id}`,
      { path: { ...path, rollout_id: rollout.id } },
    );
    expect(read.status).toBe("progressing");
    if (read.steps[0]?.reason) reasons.add(read.steps[0].reason);
    await sleep(30_000);
  }
  console.log([...reasons]);
  expect([...reasons]).toContain(
    "current step(id=1) requires 1 instances (target: 1, ratio: 0.75) with version 2. Count of target instances queried = 1. Count of healthy target instances observed = 0.",
  );
}, 900_000);
