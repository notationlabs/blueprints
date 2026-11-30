import * as prettier from "prettier";

/** The paths that `pok format` writes and `pok check` checks. */
export const FORMATTED_PATHS = [
  "schema",
  "blueprints",
  "services",
  "commands",
  "tests",
  "pok.config.ts",
];

/** Formats source as prettier formats the file at `filePath`. */
export async function formatAs(filePath: string, source: string) {
  return prettier.format(source, {
    ...(await prettier.resolveConfig(filePath)),
    filepath: filePath,
  });
}
