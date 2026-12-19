import { createHash } from "node:crypto";
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { parse } from "@babel/parser";
import * as t from "@babel/types";
import { transformSync } from "rolldown/utils";
import { type Provider, providerOf, providersCalled } from "./account.ts";
import { BANNER } from "./blueprints.ts";
import { type ClientParts, clientParts } from "./client-parts.ts";

/**
 * The files whose changes can change any test's result: the Vitest config
 * (and what it imports), the aliases of tsconfig.json, and the versions of
 * the installed packages.
 */
export const CONFIG_FILES = [
  "vitest.config.ts",
  "tsconfig.json",
  "package.json",
  "pnpm-lock.yaml",
];

const SOURCE = /\.(ts|tsx|mts|cts|js|mjs|cjs)$/;
const EXTENSIONS = [".ts", ".tsx", ".mts", ".js", ".mjs", ".json"];
// A string literal that may name a file that a test reads, such as
// "blueprints/cloudflare/r2/bucket.json".
const FILE_LITERAL = /^[\w@.-][\w@./-]*\.\w+$/;

const relative = (root: string, file: string) =>
  path.relative(root, file).split(path.sep).join("/");

const isFile = (file: string) => {
  try {
    return fs.statSync(file).isFile();
  } catch {
    return false;
  }
};

// The paths of tsconfig.json, which Vitest's config repeats as aliases.
// tsconfig.json has line comments, which JSON.parse rejects.
function aliases(root: string) {
  const file = path.join(root, "tsconfig.json");
  if (!isFile(file)) return new Map<string, string>();
  const text = fs.readFileSync(file, "utf8").replace(/^\s*\/\/.*$/gm, "");
  const paths: Record<string, string[]> =
    JSON.parse(text).compilerOptions?.paths ?? {};
  return new Map(
    Object.entries(paths).map(([name, [target]]) => [
      name,
      path.resolve(root, target!),
    ]),
  );
}

/** What the result of a test file depends on, besides the provider. */
export type Inputs = {
  fingerprint: string;
  flags: Record<string, boolean>;
  /** The hash of each file, by its path in the repo. */
  files: Record<string, string>;
  /** The parts of the generated clients among the files, by their hash. */
  clients: Record<string, ClientParts>;
  /** The providers that the test calls. Empty for a test that calls none. */
  providers: Provider[];
};

/**
 * Reads the inputs of test files. Their fingerprints change when a file, a file
 * that it imports (transitively), a file that it names in a string literal, a
 * file of {@link CONFIG_FILES}, or the flags change. Generated modules contribute
 * their executable JavaScript and its dependencies. A test that reads a file
 * whose path it computes, such as each file of a directory, does not change
 * its fingerprint when that file changes.
 *
 * `generated` has the sources, by path, of the modules that `pok generate`
 * would write. They are read in place of the files on disk.
 */
export function inputReader(
  root = process.cwd(),
  generated: ReadonlyMap<string, string> = new Map(),
) {
  const exists = (file: string) =>
    generated.has(relative(root, file)) || isFile(file);
  const alias = aliases(root);
  const hashes = new Map<string, string>();
  const imports = new Map<string, string[]>();
  const clients = new Map<string, ClientParts>();
  const called = new Map<string, Provider[]>();

  const resolve = (from: string, specifier: string) => {
    const dir = path.dirname(from);
    let base: string | undefined;
    if (specifier.startsWith(".")) base = path.resolve(dir, specifier);
    else if (alias.has(specifier)) base = alias.get(specifier);
    else {
      // Workspace packages resolve through node_modules to the repo. The
      // lockfile stands for the other packages.
      try {
        const target = fs.realpathSync(createRequire(from).resolve(specifier));
        if (!target.startsWith(root + path.sep)) return;
        if (target.includes(`${path.sep}node_modules${path.sep}`)) return;
        return target;
      } catch {
        return;
      }
    }
    if (!base) return;
    const candidates = [
      base,
      ...EXTENSIONS.map((ext) => base + ext),
      // A TypeScript source can import its `.js` name.
      base.replace(/\.js$/, ".ts"),
      ...EXTENSIONS.map((ext) => path.join(base, "index" + ext)),
    ];
    return candidates.find(exists);
  };

  const dependencies = (file: string) => {
    const cached = imports.get(file);
    if (cached) return cached;
    const found = new Set<string>();
    const bytes = generated.get(relative(root, file)) ?? fs.readFileSync(file);
    let source = SOURCE.test(file) ? bytes.toString() : undefined;
    if (source !== undefined) {
      if (relative(root, file).startsWith("tests/"))
        called.set(file, providersCalled(source));
      const isGenerated = BANNER.test(source.split("\n", 1)[0]!);
      if (isGenerated) {
        const result = transformSync(file, source);
        if (result.errors.length) throw result.errors[0];
        source = result.code;
      }
      const ast = parse(source, {
        sourceType: "module",
        plugins: ["typescript", "jsx"],
      });
      const parts = isGenerated ? clientParts(source, ast) : undefined;
      if (parts) clients.set(file, parts);
      const add = (specifier: string) => {
        const target = resolve(file, specifier);
        if (target) found.add(target);
      };
      t.traverseFast(ast, (node) => {
        if (
          (t.isImportDeclaration(node) ||
            t.isExportAllDeclaration(node) ||
            t.isExportNamedDeclaration(node)) &&
          node.source
        )
          add(node.source.value);
        else if (
          t.isCallExpression(node) &&
          t.isImport(node.callee) &&
          t.isStringLiteral(node.arguments[0])
        )
          add(node.arguments[0].value);
        else if (t.isStringLiteral(node) && FILE_LITERAL.test(node.value)) {
          for (const candidate of [
            path.resolve(root, node.value),
            path.resolve(path.dirname(file), node.value),
          ])
            if (candidate.startsWith(root + path.sep) && exists(candidate))
              found.add(candidate);
        }
      });
    }
    hashes.set(
      file,
      createHash("sha256")
        .update(source ?? bytes)
        .digest("hex"),
    );
    const list = [...found];
    imports.set(file, list);
    return list;
  };

  const closure = (entries: string[]) => {
    const seen = new Set<string>();
    const stack = [...entries];
    while (stack.length) {
      const file = stack.pop()!;
      if (seen.has(file)) continue;
      seen.add(file);
      stack.push(...dependencies(file));
    }
    return seen;
  };

  const config = CONFIG_FILES.map((file) => path.join(root, file)).filter(
    isFile,
  );

  return (testPath: string, flags: Record<string, boolean> = {}): Inputs => {
    const closed = closure([path.resolve(root, testPath), ...config]);
    const files: Inputs["files"] = {};
    const parts: Inputs["clients"] = {};
    const own = providerOf(testPath);
    const providers = new Set(own ? [own] : []);
    for (const file of [...closed].map((f) => relative(root, f)).sort()) {
      const absolute = path.join(root, file);
      const hash = hashes.get(absolute)!;
      files[file] = hash;
      const client = clients.get(absolute);
      if (client) parts[hash] = client;
      if (own) called.get(absolute)?.forEach((p) => providers.add(p));
    }
    const digest = createHash("sha256");
    digest.update(JSON.stringify(Object.entries(flags).sort()));
    for (const [file, hash] of Object.entries(files))
      digest.update(file + "\0" + hash + "\n");
    return {
      fingerprint: digest.digest("hex"),
      flags,
      files,
      clients: parts,
      providers: [...providers].sort(),
    };
  };
}

/** Reads only the fingerprints of test files, as {@link inputReader} does. */
export function fingerprinter(root = process.cwd()) {
  const inputs = inputReader(root);
  return (testPath: string, flags?: Record<string, boolean>) =>
    inputs(testPath, flags).fingerprint;
}
