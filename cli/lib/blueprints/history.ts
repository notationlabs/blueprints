import { execFileSync } from "node:child_process";
import path from "node:path";
import type { Blueprint } from "../../../schema/index.d.ts";

/** The blueprint as of the last commit, or undefined for a new file. */
export function committedBlueprint(filePath: string): Blueprint | undefined {
  const gitPath = filePath.split(path.sep).join("/");
  try {
    const raw = execFileSync("git", ["show", `HEAD:${gitPath}`], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
      maxBuffer: 64 * 1024 * 1024,
    });
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}
