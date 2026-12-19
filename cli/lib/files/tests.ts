import fs from "node:fs";
import path from "node:path";
import { parse } from "@babel/parser";
import * as t from "@babel/types";
import { today } from "../../utils/date.ts";
import { readJson } from "../../utils/json.ts";
import type { Provenance } from "./runs.ts";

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

type Title = { name: string; line: number; end: number; table: boolean };
const titles = new Map<string, { source: string; tests: Title[] }>();

function declarations(testPath: string) {
  const source = fs.readFileSync(testPath, "utf8");
  const cached = titles.get(testPath);
  if (cached?.source === source) return cached.tests;
  const tests: Title[] = [];
  const file = parse(source, { sourceType: "module", plugins: ["typescript"] });
  t.traverseFast(file, (node) => {
    if (!t.isCallExpression(node)) return;
    let callee = node.callee;
    const title = node.arguments[0];
    const name = t.isStringLiteral(title)
      ? title.value
      : t.isTemplateLiteral(title) && !title.expressions.length
        ? title.quasis[0]?.value.cooked
        : undefined;
    if (!name) return;
    let table = false;
    while (t.isMemberExpression(callee) || t.isCallExpression(callee)) {
      if (t.isCallExpression(callee)) {
        if (
          !t.isMemberExpression(callee.callee) ||
          !t.isIdentifier(callee.callee.property)
        )
          return;
        const method = callee.callee.property.name;
        if (method === "each" || method === "for") table = true;
        else if (method !== "skipIf" && method !== "runIf") return;
        callee = callee.callee.object;
      } else {
        if (
          !t.isIdentifier(callee.property) ||
          !["only", "skip", "concurrent", "sequential", "fails"].includes(
            callee.property.name,
          )
        )
          return;
        callee = callee.object;
      }
    }
    if (t.isIdentifier(callee) && ["test", "it"].includes(callee.name)) {
      tests.push({
        name,
        line: node.loc!.start.line,
        end: title!.loc!.start.line,
        table,
      });
    }
  });
  titles.set(testPath, { source, tests });
  return tests;
}

export function testNames(testPath: string) {
  return new Set(declarations(testPath).map((test) => test.name));
}

/** What a test that judges observations adds to Vitest's report. */
export type ObservationMeta = {
  observations?: Provenance[];
  /** Whether the test stopped before it could judge an observation. */
  unjudged?: boolean;
};

type Assertion = {
  status: string;
  title: string;
  location?: { line: number };
  meta?: ObservationMeta;
};

/**
 * The tests that passed, by file and name, each with the date that its evidence
 * is from. That is today, or the date of the oldest observation that the test
 * judged.
 */
export type Passed = Map<string, Map<string, string>>;

/**
 * Reads Vitest's report. A table title is verified only when every row passed.
 * A failed hook invalidates the file. `unjudged` has the files that a replay
 * can't speak for, since a test of theirs had no observation.
 * `failedObservations` has the failed files whose failed tests all judged an
 * observation, so that judging it again could pass.
 */
export function testResults(reportPath: string) {
  const report: {
    testResults: {
      name: string;
      status: string;
      assertionResults: Assertion[];
    }[];
  } = readJson(reportPath);
  const files = new Map<string, string>();
  const passed: Passed = new Map();
  const observations = new Map<string, Provenance[]>();
  const unjudged = new Set<string>();
  const failedObservations = new Set<string>();
  const date = today();
  for (const file of report.testResults) {
    const relative = path
      .relative(process.cwd(), file.name)
      .split(path.sep)
      .join("/");
    files.set(relative, file.status);
    const observed = file.assertionResults.flatMap(
      (row) => row.meta?.observations ?? [],
    );
    if (observed.length) observations.set(relative, observed);
    if (
      !observed.length ||
      file.assertionResults.some((row) => row.meta?.unjudged)
    )
      unjudged.add(relative);
    const failures = file.assertionResults.filter(
      (row) => row.status === "failed",
    );
    if (
      failures.length &&
      failures.every(({ meta }) => meta?.observations?.length && !meta.unjudged)
    )
      failedObservations.add(relative);
    if (file.status !== "passed") continue;
    const tests = declarations(relative);
    const names = new Map<string, string>();
    for (const test of tests) {
      if (tests.filter((other) => other.name === test.name).length !== 1)
        continue;
      const matches = file.assertionResults.filter((row) => {
        if (!test.table) return row.title === test.name;
        const line = row.location?.line;
        return line !== undefined && line >= test.line && line <= test.end;
      });
      if (matches.length && matches.every((row) => row.status === "passed"))
        names.set(
          test.name,
          matches
            .flatMap((row) => row.meta?.observations ?? [])
            .map(({ finishedAt }) => finishedAt.slice(0, 10))
            .reduce((oldest, next) => (next < oldest ? next : oldest), date),
        );
    }
    if (names.size) passed.set(relative, names);
  }
  return { passed, files, observations, unjudged, failedObservations };
}

export function evidence(passed: Passed) {
  return Array.from(passed, ([path, names]) =>
    Array.from(names, ([name, verifiedAt]) => ({ path, name, verifiedAt })),
  ).flat();
}
