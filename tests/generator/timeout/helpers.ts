import fs from "node:fs";
import { onTestFinished } from "vitest";

// Stands in for the Workers Builds API and the fixtures of its tests. The test
// that runs the case study sets the state, which the fingerprint of the
// observation can't cover, as it can't cover the state of a real provider.
type State = { outcome: string; cleanupFails: boolean; secret: string };
const state = (): State =>
  JSON.parse(fs.readFileSync(process.env.FAKE_PROVIDER!, "utf8"));
const log = (event: string) =>
  fs.appendFileSync(process.env.FAKE_PROVIDER! + ".log", event + "\n");

export const minutes = (count: number) => count * 60_000;

type Line = [time: number, text: string];
const start = Date.parse("2026-12-16T10:00:00Z");
const ticks = Array.from({ length: 60 }, (_, i): Line => [
  start + 5000 + i * 30_000,
  `tick ${i + 1}`,
]);
const pages = () => [
  {
    lines: [
      [start + 1000, `Authorization: Bearer ${state().secret}`] as Line,
      ...ticks,
    ],
    cursor: "a",
    truncated: true,
  },
  {
    lines: [
      [start + minutes(30) + 5000, "Build took too long and was timed out"],
    ] as Line[],
    cursor: "b",
    truncated: false,
  },
  { lines: [] as Line[], cursor: "b", truncated: false },
];

export async function connected() {
  log("fixture");
  onTestFinished(() => {
    log("cleanup");
    if (state().cleanupFails) throw new Error("cleanup failed");
  });
  return { script_tag: "worker" };
}

export const builds = {
  async createBuild(_: { script_tag: string; build_command: string }) {
    log("build");
    return { build_uuid: "build" };
  },
  async getBuildLogs({ cursor }: { build_uuid: string; cursor?: string }) {
    return pages()[cursor === undefined ? 0 : cursor === "a" ? 1 : 2]!;
  },
};

export const stopped = async (_: string, _timeout: number) => ({
  build_outcome: state().outcome,
  trigger: { build_token_secret: state().secret },
  initializing_on: new Date(start).toISOString(),
  stopped_on: new Date(start + minutes(31)).toISOString(),
});
