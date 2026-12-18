// The assertions of tests/cloudflare/workers-builds/build/timeout.slow.test.ts
// on feat/cloudflare-workers-builds, apart from the calls that they judge.
// observations.test.ts copies this file to a *.test.ts file to run it.
import { expect, test } from "vitest";
import { minutes } from "./helpers.ts";
import { timedOutBuild } from "./timeout.observation.ts";

test("a build is stopped after 30 minutes", async (context) => {
  const { build, pages } = await timedOutBuild(context);
  expect(build.build_outcome).toBe("terminated");

  const [first] = pages;
  expect(first!.truncated).toBe(true);
  const timedOut = "Build took too long and was timed out";
  expect(first!.lines.map(([, text]) => text)).not.toContain(timedOut);
  const lines = pages.flatMap((page) => page.lines);
  expect(lines.at(-1)![1]).toBe(timedOut);
  const started = Date.parse(build.initializing_on);
  const [lastTick] = lines.findLast(([, text]) => text.startsWith("tick"))!;
  expect(lastTick - started).toBeGreaterThan(minutes(29));
  expect(lastTick - started).toBeLessThan(minutes(31));
  const reported = Date.parse(build.stopped_on) - started;
  expect(reported).toBeGreaterThan(minutes(30));
  expect(reported).toBeLessThan(minutes(33));
});
