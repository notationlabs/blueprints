import fs from "node:fs";
import path from "node:path";
import type { Blueprint } from "../../../schema/index.d.ts";
import { formatAs } from "../../utils/prettier.ts";
import { readJson } from "../../utils/json.ts";

const BLUEPRINTS_DIR = "blueprints";

export type BlueprintFile = { filePath: string; blueprint: Blueprint };

function listBlueprintFiles(dir = BLUEPRINTS_DIR): string[] {
  return fs
    .readdirSync(dir)
    .sort()
    .flatMap((entry) => {
      const full = path.join(dir, entry);
      if (fs.statSync(full).isDirectory()) return listBlueprintFiles(full);
      return entry.endsWith(".json") ? [full] : [];
    });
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
