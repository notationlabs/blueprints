import fs from "node:fs";
import path from "node:path";
import * as prettier from "prettier";
import { listBlueprintFiles, walkObjects } from "./blueprints.ts";

/**
 * Sets `verifiedAt` to today on each test citation whose file passed, and
 * returns the blueprints that changed.
 */
export async function recordVerifiedAt(passedPaths: Set<string>) {
  const today = new Date().toISOString().slice(0, 10);
  const updated: { filePath: string; count: number }[] = [];
  for (const filePath of listBlueprintFiles()) {
    const bp = JSON.parse(fs.readFileSync(filePath, "utf8"));
    let count = 0;
    walkObjects(bp, (obj) => {
      for (const test of Array.isArray(obj.tests) ? obj.tests : []) {
        if (passedPaths.has(test.path) && test.verifiedAt !== today) {
          test.verifiedAt = today;
          count += 1;
        }
      }
    });
    if (count === 0) continue;
    const options = await prettier.resolveConfig(filePath);
    fs.writeFileSync(
      filePath,
      await prettier.format(JSON.stringify(bp), {
        ...options,
        filepath: filePath,
      }),
    );
    updated.push({ filePath, count });
  }
  return { today, updated };
}

/** The test files that passed, from vitest's JSON report. */
export function passedFiles(reportPath: string): Set<string> {
  const report: { testResults: { name: string; status: string }[] } =
    JSON.parse(fs.readFileSync(reportPath, "utf8"));
  return new Set(
    report.testResults
      .filter((result) => result.status === "passed")
      .map((result) =>
        path.relative(process.cwd(), result.name).split(path.sep).join("/"),
      ),
  );
}
