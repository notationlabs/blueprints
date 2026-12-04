import fs from "node:fs";
import path from "node:path";
import type { Blueprint } from "../../../schema/index.d.ts";
import { formatAs } from "../../utils/prettier.ts";
import { readJson } from "../../utils/json.ts";

const BLUEPRINTS_DIR = "blueprints";

export type BlueprintFile = { filePath: string; blueprint: Blueprint };

const EXCLUDE = [
  `${BLUEPRINTS_DIR}/dist/**`,
  `${BLUEPRINTS_DIR}/node_modules/**`,
];

// The JSON files of the package that aren't blueprints.
const PACKAGE_FILES = new Set(
  ["package.json", "tsconfig.json"].map((name) =>
    path.join(BLUEPRINTS_DIR, name),
  ),
);

// A blueprint is at `blueprints/<provider>/<service>/<resource>.json`.
function listBlueprintFiles() {
  return fs
    .globSync(`${BLUEPRINTS_DIR}/*/*/*.json`, { exclude: EXCLUDE })
    .sort();
}

/**
 * The JSON files in `blueprints` that aren't at the path of a blueprint, other
 * than the package's own files. The CLI reads no blueprint from them.
 */
export function misplacedBlueprintFiles() {
  const placed = new Set(listBlueprintFiles());
  return fs
    .globSync(`${BLUEPRINTS_DIR}/**/*.json`, { exclude: EXCLUDE })
    .filter((filePath) => !placed.has(filePath) && !PACKAGE_FILES.has(filePath))
    .sort();
}

export function readBlueprints(): BlueprintFile[] {
  return listBlueprintFiles().map((filePath) => ({
    filePath,
    blueprint: readJson(filePath),
  }));
}

export async function writeBlueprint(filePath: string, blueprint: Blueprint) {
  fs.writeFileSync(
    filePath,
    await formatAs(filePath, JSON.stringify(blueprint)),
  );
}

/** The id that a blueprint file's path gives, such as `aws/logs/log-group`. */
export function idFromPath(filePath: string) {
  return path
    .relative(BLUEPRINTS_DIR, filePath)
    .replace(/\.json$/, "")
    .split(path.sep)
    .join("/");
}
