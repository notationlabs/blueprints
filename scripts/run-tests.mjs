import fs from "node:fs";
import path from "node:path";
import * as prettier from "prettier";
import { startVitest } from "vitest/node";

const BLUEPRINTS_DIR = "blueprints";

function listFilesRecursive(dir, predicate) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...listFilesRecursive(full, predicate));
    } else if (predicate(full)) {
      results.push(full);
    }
  }
  return results.sort();
}

function toRepoPosix(filePath) {
  return path
    .relative(process.cwd(), path.resolve(filePath))
    .split(path.sep)
    .join("/");
}

function walkObjects(value, visit) {
  if (!value || typeof value !== "object") return;
  if (Array.isArray(value)) {
    for (const item of value) walkObjects(item, visit);
    return;
  }
  visit(value);
  for (const child of Object.values(value)) {
    walkObjects(child, visit);
  }
}

async function updateVerifiedAt(passedPaths, todayUtc) {
  if (passedPaths.size === 0) return [];
  const blueprintFiles = listFilesRecursive(BLUEPRINTS_DIR, (f) =>
    f.endsWith(".json"),
  );
  const updated = [];

  for (const filePath of blueprintFiles) {
    const raw = fs.readFileSync(filePath, "utf8");
    const bp = JSON.parse(raw);
    let count = 0;

    walkObjects(bp, (obj) => {
      for (const test of Array.isArray(obj.tests) ? obj.tests : []) {
        if (passedPaths.has(test.path) && test.verifiedAt !== todayUtc) {
          test.verifiedAt = todayUtc;
          count += 1;
        }
      }
    });

    if (count > 0) {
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
  }

  return updated;
}

const args = process.argv.slice(2);
// Without --record the blueprints are left alone, so that tests can run in
// parallel while another process edits a blueprint.
const record = args.includes("--record");
// Tests named *.slow.test.ts take hours. They run only with --slow, and then
// only they run.
const slow = args.includes("--slow");
const filters = args.filter((a) => a !== "--record" && a !== "--slow");

const SLOW_TESTS = "tests/**/*.slow.test.ts";
const vitest = await startVitest("test", filters, {
  watch: false,
  ...(slow ? { include: [SLOW_TESTS] } : { exclude: [SLOW_TESTS] }),
});
const modules = vitest.state.getTestModules();
await vitest.close();

const passedPaths = new Set(
  modules
    .filter((module) => module.ok() && module.state() === "passed")
    .map((module) => toRepoPosix(module.moduleId)),
);

const todayUtc = new Date().toISOString().slice(0, 10);
const updated = record ? await updateVerifiedAt(passedPaths, todayUtc) : [];
for (const { filePath, count } of updated) {
  console.log(
    `Updated verifiedAt to ${todayUtc} in ${filePath} (${count} citation${count === 1 ? "" : "s"}).`,
  );
}

if (modules.length === 0 || modules.some((module) => !module.ok())) {
  process.exitCode = 1;
}
