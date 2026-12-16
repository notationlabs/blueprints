import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { listServiceIds } from "./services.ts";

/** Only narrow generation when every selector names a test in the same service. */
export function testService(files: string[], services = listServiceIds()) {
  const matches = files.map((file) =>
    services.find(
      (id) =>
        file.startsWith("tests/" + id + "/") && !file.split("/").includes(".."),
    ),
  );
  const first = matches[0];
  return first && matches.every((id) => id === first) ? first : undefined;
}

/** A second local run could exhaust the same quota or overwrite the first run's evidence. */
export async function withTestLock<T>(
  run: () => Promise<T>,
  dir = os.tmpdir(),
) {
  const lock = path.join(dir, "notation-blueprints-live.lock");
  try {
    fs.writeFileSync(
      lock,
      JSON.stringify({ pid: process.pid, cwd: process.cwd() }),
      { flag: "wx", mode: 0o600 },
    );
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
    throw new Error(
      `Another provider test run owns ${lock}. If interrupted, verify cleanup before removing its lock.`,
    );
  }
  try {
    return await run();
  } finally {
    fs.unlinkSync(lock);
  }
}
