import fs from "node:fs";
import path from "node:path";

/**
 * Reads the calls that tests/calls.ts recorded in `dir`: the identifiers of
 * the client methods that each test file called. Leaves out a file whose
 * recording is incomplete, as a method that it called could be missing.
 */
export function readCalls(dir: string, root = process.cwd()) {
  const calls = new Map<string, string[]>();
  if (!fs.existsSync(dir)) return calls;
  const incomplete = new Set<string>();
  for (const entry of fs.readdirSync(dir)) {
    // A line that was cut off makes the recording incomplete.
    const lines = fs
      .readFileSync(path.join(dir, entry), "utf8")
      .split("\n")
      .slice(0, -1)
      .map((line) => JSON.parse(line));
    const testPath: string | undefined = lines.find((l) => l.file)?.file;
    if (!testPath) continue;
    const file = path.relative(root, testPath).split(path.sep).join("/");
    if (!lines.some((l) => l.complete)) incomplete.add(file);
    const called = lines.flatMap((l): string[] => (l.call ? [l.call] : []));
    calls.set(
      file,
      [...new Set([...(calls.get(file) ?? []), ...called])].sort(),
    );
  }
  for (const file of incomplete) calls.delete(file);
  return calls;
}
