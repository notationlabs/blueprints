import { setTimeout as sleep } from "node:timers/promises";
import { afterAll, beforeAll, expect, test } from "vitest";
import { call } from "../guard.ts";
import {
  accountId,
  type Application,
  createApplication,
  deleteTestImage,
  getApplication,
  pushTestImage,
  removeCreated,
  settle,
  type TestImage,
} from "./helpers.ts";

// What the application's GET and the rollout's own reads show while a rollout
// is active, and what a second rollout, a DELETE and the `next` action do
// meanwhile. The reads of a rollout and its `next` action are calls of
// Wrangler's client that Cloudflare's API model doesn't list:
// https://github.com/cloudflare/workers-sdk/blob/main/packages/containers-shared/src/client/services/RolloutsService.ts

let a: TestImage;
let b: TestImage;
let c: TestImage;

beforeAll(async () => {
  a = await pushTestImage("ra-a");
  b = await pushTestImage("ra-b");
  c = await pushTestImage("ra-c");
});
afterAll(removeCreated);
afterAll(async () => {
  for (const image of [a, b, c]) if (image) await deleteTestImage(image);
});

const APPLICATION = "/accounts/{account_id}/containers/applications";
const ROLLOUTS = `${APPLICATION}/{application_id}/rollouts`;
const ROLLOUT = `${ROLLOUTS}/{rollout_id}`;

type Rollout = {
  id: string;
  status: string;
  kind: string;
  current_version: number;
  target_version: number;
  steps?: { id: number; status: string; reason?: string }[];
};

const at = (id: string, rollout?: string) => ({
  account_id: accountId,
  application_id: id,
  ...(rollout ? { rollout_id: rollout } : {}),
});

// Sends the rollout with the transport, which returns the whole answer.
async function startRollout(
  id: string,
  image: string,
  kind: "full_auto" | "full_manual" = "full_auto",
) {
  const answer = await call<{ success: boolean; result: Rollout }>(
    `POST ${ROLLOUTS}`,
    {
      path: at(id),
      body: {
        description: "bp",
        strategy: "rolling",
        kind,
        step_percentage: 100,
        target_configuration: { image },
      },
    },
  );
  expect(answer.success).toBe(true);
  return answer.result;
}

const readRollout = async (id: string, rollout: string) =>
  (await call<{ result: Rollout }>(`GET ${ROLLOUT}`, { path: at(id, rollout) }))
    .result;

const listRollouts = async (id: string) =>
  (await call<{ result: Rollout[] }>(`GET ${ROLLOUTS}`, { path: at(id) }))
    .result;

const activeOf = (application: Application) =>
  (application as { active_rollout_id?: string }).active_rollout_id;

type Seen = {
  ms: number;
  active?: string;
  version: number;
  image?: string;
};

/**
 * Reads the application every second until the GET leaves out
 * `active_rollout_id`, for up to `limit` milliseconds, and returns what each
 * read showed, with the time since `since`.
 */
async function untilDone(id: string, since: number, limit = 300_000) {
  const seen: Seen[] = [];
  for (;;) {
    const application = await getApplication(id);
    const read = {
      ms: Date.now() - since,
      active: activeOf(application),
      version: application.version,
      image: application.configuration.image,
    };
    seen.push(read);
    if (!read.active) return seen;
    if (read.ms > limit) {
      throw new Error(`the rollout of ${id} was active after ${read.ms} ms`);
    }
    await sleep(1000);
  }
}

test("a full_auto rollout of an application without instances can stay active for about 16 seconds after its call returns, and until active_rollout_id is gone the GET gives the old configuration and version", async () => {
  const made = await createApplication("ra-auto", a.image);
  const sent = Date.now();
  const rollout = await startRollout(made.id, b.image);
  expect(rollout).toMatchObject({
    status: "progressing",
    kind: "full_auto",
    current_version: 1,
    target_version: 2,
  });
  const seen = await untilDone(made.id, sent);
  const active = seen.filter((read) => read.active);
  console.log(
    `full_auto, no instances: active in ${active.length} of ${seen.length} reads, last seen active at ${active.at(-1)?.ms ?? "-"} ms, done at ${seen.at(-1)!.ms} ms`,
  );
  for (const read of active) {
    expect(read).toMatchObject({
      active: rollout.id,
      version: 1,
      image: a.image,
    });
  }
  expect(seen.at(-1)).toMatchObject({ version: 2, image: b.image });
  expect((await readRollout(made.id, rollout.id)).status).toBe("completed");
  expect((await listRollouts(made.id)).map((r) => r.id)).toEqual([rollout.id]);
});

test("a full_auto rollout of an application with an instance waits for a healthy instance of the new version, and the rollout's step gives the reason", async () => {
  const made = await createApplication("ra-instance", a.image, {
    instances: 1,
    max_instances: 1,
  });
  const sent = Date.now();
  const rollout = await startRollout(made.id, b.image);
  const reasons = new Set<string>();
  const seen: Seen[] = [];
  for (;;) {
    const application = await getApplication(made.id);
    const step = (await readRollout(made.id, rollout.id)).steps?.[0];
    if (step?.reason) reasons.add(step.reason);
    const read = {
      ms: Date.now() - sent,
      active: activeOf(application),
      version: application.version,
      image: application.configuration.image,
    };
    seen.push(read);
    if (!read.active) break;
    expect(read).toMatchObject({ version: 1, image: a.image });
    if (read.ms > 300_000) throw new Error("the rollout didn't complete");
    await sleep(2000);
  }
  const active = seen.filter((read) => read.active);
  console.log(
    `full_auto, 1 instance: last seen active at ${active.at(-1)?.ms ?? "-"} ms, done at ${seen.at(-1)!.ms} ms`,
    [...reasons],
  );
  expect(seen.at(-1)).toMatchObject({ version: 2, image: b.image });
  expect([...reasons]).toContainEqual(
    expect.stringMatching(
      /^current step\(id=1\) requires 1 instances .* with version 2\. .*Count of healthy target instances observed = 0\.$/,
    ),
  );
  expect([...reasons]).toContain(
    "current step(id=1) has the required target instances. moving this step to completed.",
  );
});

test("a rollout sent while another is active is accepted and replaces it: active_rollout_id names the new rollout, the earlier one becomes replaced, and the application skips the earlier target version", async () => {
  const made = await createApplication("ra-replace", a.image, {
    instances: 1,
    max_instances: 1,
  });
  const sent = Date.now();
  const first = await startRollout(made.id, b.image);
  expect((await readRollout(made.id, first.id)).status).toBe("progressing");
  const second = await startRollout(made.id, c.image);
  expect(second).toMatchObject({
    status: "progressing",
    current_version: 1,
    target_version: 3,
  });
  expect(second.id).not.toBe(first.id);
  expect((await readRollout(made.id, first.id)).status).toBe("replaced");
  const seen = await untilDone(made.id, sent);
  console.log(`replaced, 1 instance: done at ${seen.at(-1)!.ms} ms`);
  for (const read of seen.slice(0, -1)) {
    expect(read).toMatchObject({
      active: second.id,
      version: 1,
      image: a.image,
    });
  }
  expect(seen.at(-1)).toMatchObject({ version: 3, image: c.image });
  const listed = await listRollouts(made.id);
  expect(listed.map((r) => [r.id, r.status])).toEqual([
    [second.id, "completed"],
    [first.id, "replaced"],
  ]);
});

test("a full_manual rollout stays pending, with active_rollout_id, for 5 minutes, until the action next starts it; next on a completed rollout is refused with 400 1000", async () => {
  const made = await createApplication("ra-manual", a.image);
  const rollout = await startRollout(made.id, b.image, "full_manual");
  expect(rollout).toMatchObject({ status: "pending", kind: "full_manual" });
  const started = Date.now();
  while (Date.now() - started < 300_000) {
    const application = await getApplication(made.id);
    expect(activeOf(application)).toBe(rollout.id);
    expect(application.version).toBe(1);
    expect((await readRollout(made.id, rollout.id)).status).toBe("pending");
    await sleep(30_000);
  }
  const next = () =>
    call<{
      result: { success: boolean; message: string; rollout: Rollout };
    }>(`POST ${ROLLOUT}`, {
      path: at(made.id, rollout.id),
      body: { action: "next" },
    });
  const moved = await next();
  expect(moved.result).toMatchObject({
    success: true,
    message: "Rollout action applied",
    rollout: { id: rollout.id, status: "progressing" },
  });
  const sent = Date.now();
  const seen = await untilDone(made.id, sent);
  console.log(`full_manual after next: done at ${seen.at(-1)!.ms} ms`);
  expect(seen.at(-1)).toMatchObject({ version: 2, image: b.image });
  const again = await settle(next());
  expect(again.ok).toBe(false);
  if (again.ok) return;
  expect(again.error).toMatchObject({
    status: 400,
    code: "1000",
    message: '{"error":"Rollout is already completed"}',
  });
}, 600_000);

test("a rollout sent while a full_manual rollout is pending is accepted, and the pending rollout stays pending and isn't marked replaced", async () => {
  const made = await createApplication("ra-over", a.image);
  const pending = await startRollout(made.id, b.image, "full_manual");
  const second = await startRollout(made.id, c.image);
  expect(second).toMatchObject({ current_version: 1, target_version: 3 });
  const seen = await untilDone(made.id, Date.now());
  for (const read of seen.slice(0, -1)) expect(read.active).toBe(second.id);
  expect(seen.at(-1)).toMatchObject({ version: 3, image: c.image });
  expect((await readRollout(made.id, pending.id)).status).toBe("pending");
});

test("a DELETE of an application whose rollout is active is accepted with the usual message, and the rollout's GET still answers afterwards", async () => {
  const made = await createApplication("ra-delete", a.image);
  const rollout = await startRollout(made.id, b.image, "full_manual");
  expect(activeOf(await getApplication(made.id))).toBe(rollout.id);
  const answer = await call<{ success: boolean; result: unknown }>(
    `DELETE ${APPLICATION}/{application_id}`,
    { path: at(made.id) },
  );
  expect(answer).toMatchObject({
    success: true,
    result: {
      message: `Application ${made.id} has been deleted. It might take a while for all the app instances to completely shutdown.`,
    },
  });
  const read = await settle(getApplication(made.id));
  expect(read.ok ? undefined : read.error.code).toBe("1609");
  expect(await readRollout(made.id, rollout.id)).toMatchObject({
    id: rollout.id,
    status: "pending",
  });
});

test("a DELETE of an application whose full_auto rollout is progressing on an instance is accepted", async () => {
  const made = await createApplication("ra-delete-auto", a.image, {
    instances: 1,
    max_instances: 1,
  });
  const rollout = await startRollout(made.id, b.image);
  expect((await readRollout(made.id, rollout.id)).status).toBe("progressing");
  const answer = await call<{ success: boolean }>(
    `DELETE ${APPLICATION}/{application_id}`,
    { path: at(made.id) },
  );
  expect(answer.success).toBe(true);
  const read = await settle(getApplication(made.id));
  expect(read.ok ? undefined : read.error.code).toBe("1609");
});
