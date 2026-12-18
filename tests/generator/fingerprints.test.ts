import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test, expect } from "vitest";
import { fingerprinter } from "../../cli/lib/files/fingerprints.ts";

function project(onTestFinished: (fn: () => void) => void) {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "fp-")));
  onTestFinished(() => fs.rmSync(root, { recursive: true, force: true }));
  const write = (file: string, text: string) => {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    fs.writeFileSync(path.join(root, file), text);
  };
  write(
    "tsconfig.json",
    `{
  // The sources, as in the repo.
  "compilerOptions": { "paths": { "@lib/core": ["./core/index.ts"] } }
}`,
  );
  write("vitest.config.ts", `import { shared } from "./config/shared";\n`);
  write("config/shared.ts", "export const shared = 1;\n");
  write("pnpm-lock.yaml", "lockfileVersion: 9\n");
  write("core/index.ts", `export * from "./deep.ts";\n`);
  write("core/deep.ts", "export const deep = 1;\n");
  write("tests/a/helpers.ts", `import "@lib/core";\nexport const h = 1;\n`);
  write(
    "tests/a/one.test.ts",
    `import { h } from "./helpers";
import "vitest";
const data = () => import("../data/rows.json");
const text = fs.readFileSync("fixtures/blueprint.json", "utf8");\n`,
  );
  write("tests/data/rows.json", "[]\n");
  write("fixtures/blueprint.json", "{}\n");
  write("tests/b/two.test.ts", `import "../a/helpers.ts";\n`);
  write("tests/c/three.test.ts", "export {};\n");
  write("unrelated.ts", "export {};\n");
  return { root, write };
}

test("a fingerprint changes with the file, its transitive imports, the files it names, the config and the flags", ({
  onTestFinished,
}) => {
  const { root, write } = project(onTestFinished);
  const files = [
    "tests/a/one.test.ts",
    "tests/b/two.test.ts",
    "tests/c/three.test.ts",
  ];
  const take = (flags = {}) => {
    const fingerprint = fingerprinter(root);
    return files.map((file) => fingerprint(file, flags));
  };
  const initial = take();
  expect(new Set(initial).size).toBe(3);
  expect(take()).toEqual(initial);
  write("unrelated.ts", "export const changed = 1;\n");
  expect(take()).toEqual(initial);

  const changes: [string, string, boolean[]][] = [
    ["tests/a/one.test.ts", "// edited\n", [true, false, false]],
    ["core/deep.ts", "// edited\n", [true, true, false]],
    ["tests/data/rows.json", "[1]\n", [true, false, false]],
    ["fixtures/blueprint.json", "{ }\n", [true, false, false]],
    ["config/shared.ts", "// edited\n", [true, true, true]],
    ["pnpm-lock.yaml", "# edited\n", [true, true, true]],
  ];
  for (const [file, append, changed] of changes) {
    const before = take();
    fs.appendFileSync(path.join(root, file), append);
    const after = take();
    expect(
      after.map((fp, i) => fp !== before[i]),
      file,
    ).toEqual(changed);
  }
  const before = take();
  expect(take({ cost: true })).not.toEqual(before);
  expect(take({ cost: false })).toEqual(take({ cost: false }));
});

test("generated client types do not invalidate live evidence, but executable changes do", ({
  onTestFinished,
}) => {
  const { root, write } = project(onTestFinished);
  const file = "tests/client.test.ts";
  const client = "blueprints/cloudflare/builds.ts";
  const banner =
    "// Generated from the blueprints of cloudflare/builds by `pok generate`. Do not edit.\n";
  const fingerprint = () => fingerprinter(root)(file);
  write(file, 'import "../blueprints/cloudflare/builds.ts";');
  write("blueprints/cloudflare/types.ts", "export type DateValue = string;");
  write("blueprints/cloudflare/transport.ts", "export const status = 403;");
  const body =
    'import { status } from "./transport.ts"; export function read(): Output { return { status, deleted_on: "date" }; }';
  write(
    client,
    banner +
      "export type Output = { status: number; deleted_on: string }; " +
      body,
  );
  const initial = fingerprint();
  write(
    client,
    banner +
      'import type { DateValue } from "./types.ts"; export type Output = { status: number; deleted_on: DateValue | null }; ' +
      body,
  );
  expect(fingerprint()).toBe(initial);
  write(
    "blueprints/cloudflare/types.ts",
    "export type DateValue = string | null;",
  );
  expect(fingerprint()).toBe(initial);
  write("blueprints/cloudflare/transport.ts", "export const status = 404;");
  expect(fingerprint()).not.toBe(initial);
  write("blueprints/cloudflare/transport.ts", "export const status = 403;");
  write(
    client,
    banner + "export type Output = unknown; " + body.replace('"date"', "null"),
  );
  expect(fingerprint()).not.toBe(initial);
});
