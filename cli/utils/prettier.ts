import * as prettier from "prettier";

/** Formats source as prettier formats the file at `filePath`. */
export async function formatAs(filePath: string, source: string) {
  return prettier.format(source, {
    ...(await prettier.resolveConfig(filePath)),
    filepath: filePath,
  });
}
