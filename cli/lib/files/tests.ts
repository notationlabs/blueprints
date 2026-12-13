import fs from "node:fs";
import path from "node:path";
import { readJson } from "../../utils/json.ts";

const TESTS_DIR = "tests";

/** The test files of a blueprint, in `tests/<blueprint id>/`. */
export function listTestFiles(blueprintId: string): string[] {
  const dir = path.join(TESTS_DIR, blueprintId);
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .sort()
    .filter((entry) => entry.endsWith(".test.ts"))
    .map((entry) => path.join(dir, entry));
}

// The names given to `test` or `it` in a test file. The name of a
// `test.each(table)(name, …)` follows the table.
export function testNames(testPath: string) {
  const source = fs.readFileSync(testPath, "utf8");
  const call =
    /(?:\b(?:test|it)(?:\.\w+)*|\]\))\(\s*(["'`])((?:\\.|(?!\1)[^\\])*)\1/g;
  return new Set(
    [...source.matchAll(call)].map((m) => m[2]!.replace(/\\(.)/g, "$1")),
  );
}

/**
 * The test files whose tests all passed, from vitest's JSON report, relative
 * to the repo. A file with a skipped test, such as one tagged `cost` in a run
 * without `--cost`, is left out, as its citations were not all proved.
 */
export function passedFiles(reportPath: string): Set<string> {
  const report: {
    testResults: {
      name: string;
      status: string;
      assertionResults: { status: string }[];
    }[];
  } = readJson(reportPath);
  return new Set(
    report.testResults
      .filter(
        (result) =>
          result.status === "passed" &&
          result.assertionResults.every((test) => test.status === "passed"),
      )
      .map((result) =>
        path.relative(process.cwd(), result.name).split(path.sep).join("/"),
      ),
  );
}
