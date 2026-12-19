// Loaded before each test file by `pok test --run`. Records the client methods
// that the file calls, in its tests, hooks and cleanup, so that a later batch
// can tell which changes of a generated client could affect it. A client that
// a test uses in another process isn't recorded.
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, expect, vi } from "vitest";

const target = path.join(process.env.BLUEPRINTS_CALLS!, randomUUID());
const seen = new Set<string>();
let failed = false;

// Each line is on disk before the call is made, so that calls after the last
// hook count too. A write that fails must not fail a live test, so it only
// leaves the recording incomplete.
function write(line: { file?: string; call?: string; complete?: boolean }) {
  try {
    fs.appendFileSync(target, JSON.stringify(line) + "\n", { mode: 0o600 });
  } catch {
    failed = true;
    fs.rmSync(target, { force: true });
  }
}

vi.mock("@notation/blueprints-core/internal", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../core/internal.ts")>();
  const clientMethod: typeof actual.clientMethod = (call, run) =>
    actual.clientMethod(call, (input, options) => {
      if (!seen.has(call)) {
        seen.add(call);
        write({ call });
      }
      return run(input, options);
    });
  return { ...actual, clientMethod };
});

beforeAll(() => write({ file: expect.getState().testPath }));
// Hooks run in reverse order, so this follows the cleanup of the file.
afterAll(() => {
  if (!failed) write({ complete: true });
});
