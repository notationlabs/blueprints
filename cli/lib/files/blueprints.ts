import fs from "node:fs";
import path from "node:path";
import type { Blueprint } from "../../../schema/index.d.ts";
import { formatAs } from "../../utils/prettier.ts";
import { readJson } from "../../utils/json.ts";

const BLUEPRINTS_DIR = "blueprints";

export type BlueprintFile = { filePath: string; blueprint: Blueprint };

// Each provider's directory is its package, such as
// `@notation/blueprints-cloudflare` in `blueprints/cloudflare`.
const EXCLUDE = [
  `${BLUEPRINTS_DIR}/*/dist/**`,
  `${BLUEPRINTS_DIR}/*/node_modules/**`,
];

// The JSON files of a provider's package that aren't blueprints.
const isPackageFile = (filePath: string) =>
  path.dirname(path.dirname(filePath)) === BLUEPRINTS_DIR &&
  ["package.json", "tsconfig.json"].includes(path.basename(filePath));

// A blueprint is at `blueprints/<provider>/<service>/<resource>.json`.
function listBlueprintFiles() {
  return fs
    .globSync(`${BLUEPRINTS_DIR}/*/*/*.json`, { exclude: EXCLUDE })
    .sort();
}

/**
 * The JSON files in `blueprints` that aren't at the path of a blueprint, other
 * than the providers' package files. The CLI reads no blueprint from them.
 */
export function misplacedBlueprintFiles() {
  const placed = new Set(listBlueprintFiles());
  return fs
    .globSync(`${BLUEPRINTS_DIR}/**/*.json`, { exclude: EXCLUDE })
    .filter((filePath) => !placed.has(filePath) && !isPackageFile(filePath))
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
