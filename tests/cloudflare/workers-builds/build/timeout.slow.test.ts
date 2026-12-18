import { expect, test } from "vitest";
import { billable } from "../helpers.ts";
import { timedOutBuild } from "./timeout.observation.ts";

const minutes = (count: number) => count * 60_000;

test(
  "a build is stopped after 30 minutes with outcome terminated, and the cursor of its logs gives the lines that the first page leaves out",
  { ...billable, timeout: minutes(50) },
  async (context) => {
    const { build, pages } = await timedOutBuild(context);
    expect(build.build_outcome).toBe("terminated");

    const first = pages[0]!;
    expect(first.truncated).toBe(true);
    expect(first.lines.map(({ text }) => text)).not.toContain("timed out");
    const lines = pages.flatMap((page) => page.lines);
    expect(lines.at(-1)!.text).toBe("timed out");
    const started = Date.parse(build.initializing_on);
    const { at: lastTick } = lines.findLast(({ text }) => text === "tick")!;
    expect(lastTick - started).toBeGreaterThan(minutes(29));
    expect(lastTick - started).toBeLessThan(minutes(31));
    const reported = Date.parse(build.stopped_on) - started;
    expect(reported).toBeGreaterThan(minutes(30));
    expect(reported).toBeLessThan(minutes(33));
  },
);
