import { expect, test } from "vitest";
import { account, billable, builds, connected, stopped } from "../helpers.ts";

const minutes = (count: number) => count * 60_000;

test(
  "a build is stopped after 30 minutes with outcome terminated, and the cursor of its logs gives the lines that the first page leaves out",
  { ...billable, timeout: minutes(50) },
  async () => {
    const fixture = await connected();
    await builds.updateWorkerBuildConfig({
      ...account,
      script_tag: fixture.script_tag,
      production_settings: {
        build_command:
          "for i in $(seq 1 90); do echo tick $i; sleep 30; done; echo finished",
      },
    });
    const { build_uuid } = await builds.createBuild({
      ...account,
      external_script_id: fixture.script_tag,
      branch: "main",
    });
    const done = await stopped(build_uuid, minutes(45));
    expect(done.build_outcome).toBe("terminated");

    type Line = [time: number, text: string];
    const first = await builds.getBuildLogs({ ...account, build_uuid });
    expect(first.truncated).toBe(true);
    const lines = [...(first.lines as Line[])];
    const timedOut = "Build took too long and was timed out";
    expect(lines.map(([, text]) => text)).not.toContain(timedOut);
    for (let { cursor } = first; ;) {
      const page = await builds.getBuildLogs({
        ...account,
        build_uuid,
        cursor,
      });
      if (page.lines.length === 0) break;
      lines.push(...(page.lines as Line[]));
      cursor = page.cursor;
    }
    expect(lines.at(-1)![1]).toBe(timedOut);
    const started = Date.parse(done.initializing_on!);
    const [lastTick] = lines.findLast(([, text]) => text.startsWith("tick"))!;
    expect(lastTick - started).toBeGreaterThan(minutes(29));
    expect(lastTick - started).toBeLessThan(minutes(31));
    const reported = Date.parse(done.stopped_on!) - started;
    expect(reported).toBeGreaterThan(minutes(30));
    expect(reported).toBeLessThan(minutes(33));
  },
);
