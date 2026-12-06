// Builds the package's modules into `dist`, with the AWS SDK bundled in them,
// so that the package has no dependency on the SDK. `tsc` writes the
// declarations, which don't name the SDK's types.
//
// The SDK and the packages that it depends on are under the Apache License
// 2.0 and other licences, which require that a copy of the code comes with
// their licences and notices. The build writes them to
// `dist/THIRD-PARTY-NOTICES.txt`, and marks each file with bundled code.

import fs from "node:fs";
import path from "node:path";
import { defineConfig, type Plugin } from "rolldown";

const NOTICES = "THIRD-PARTY-NOTICES.txt";

// The NOTICE file of each repository whose packages the bundle holds, for the
// packages that leave it out of npm. Apache 2.0 §4(d) requires that a copy of
// the code carries it. `null` marks a repository that has been checked and has
// no NOTICE. The build fails on a repository that isn't here, so that a new
// one is checked before it ships.
const UPSTREAM_NOTICES: Record<string, string | null> = {
  // https://github.com/aws/aws-sdk-js-v3 has no NOTICE.
  "aws/aws-sdk-js-v3": null,
  // https://github.com/smithy-lang/smithy-typescript/blob/main/NOTICE
  "smithy-lang/smithy-typescript":
    "Smithy Typescript\nCopyright 2019 Amazon.com, Inc. or its affiliates. All Rights Reserved.",
  // https://github.com/awslabs/aws-lambda-invoke-store/blob/main/NOTICE
  "awslabs/aws-lambda-invoke-store":
    "Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.",
};

type Package = {
  name: string;
  version: string;
  license: string;
  repository: string;
  /** Undefined when the package has no licence file. */
  licenceText: string | undefined;
  noticeText: string | undefined;
};

// The directory of the package that holds a bundled module: the nearest one
// with a package.json that has a name, since a package's subdirectories can
// have a package.json that only sets the module type.
function packageDir(moduleId: string) {
  let dir = path.dirname(moduleId);
  while (dir !== path.dirname(dir)) {
    const file = path.join(dir, "package.json");
    if (fs.existsSync(file) && JSON.parse(fs.readFileSync(file, "utf8")).name)
      return dir;
    dir = path.dirname(dir);
  }
  throw new Error(`no package holds ${moduleId}`);
}

function readFile(dir: string, pattern: RegExp) {
  const name = fs.readdirSync(dir).find((f) => pattern.test(f));
  return name && fs.readFileSync(path.join(dir, name), "utf8").trim();
}

function readPackage(dir: string): Package {
  const json = JSON.parse(
    fs.readFileSync(path.join(dir, "package.json"), "utf8"),
  );
  const repository: string =
    typeof json.repository === "string"
      ? json.repository
      : (json.repository?.url ?? "");
  const upstream = Object.entries(UPSTREAM_NOTICES).find(([repo]) =>
    repository.includes(repo),
  );
  if (!upstream)
    throw new Error(
      `${json.name} is from ${repository || "no repository"}, which UPSTREAM_NOTICES doesn't list`,
    );
  return {
    name: json.name,
    version: json.version,
    license: json.license,
    repository: repository.replace(/^git\+/, ""),
    licenceText: readFile(dir, /^(licen[cs]e|copying)(\..*)?$/i),
    noticeText: readFile(dir, /^notice(\..*)?$/i) ?? upstream[1] ?? undefined,
  };
}

const isThirdParty = (moduleId: string) => moduleId.includes("/node_modules/");

// Writes the notices file, with each licence text once, followed by the
// packages that it covers.
function noticesSource(packages: Package[]) {
  const rule = "-".repeat(78);
  const byLicence = Map.groupBy(packages, (p) => p.licenceText!);
  const sections = [...byLicence].map(([text, covered]) => {
    const list = covered.map((p) => {
      const notice = p.noticeText
        ? `\n\n  NOTICE:\n${p.noticeText.replace(/^/gm, "  ")}\n`
        : "";
      return `- ${p.name}@${p.version} (${p.license}) ${p.repository}${notice}`;
    });
    return [rule, "", list.join("\n"), "", text].join("\n");
  });
  return [
    "`@notation/blueprints-aws` bundles the following third-party packages in",
    "the files of `dist`. The build has modified them: it has bundled,",
    "tree-shaken and minified their code. Each package is listed with its",
    "licence and, where it has one, its NOTICE.",
    "",
    ...sections,
    "",
  ].join("\n");
}

const notices = (): Plugin => ({
  name: "third-party-notices",
  generateBundle(_, bundle) {
    const dirs = new Set<string>();
    for (const file of Object.values(bundle)) {
      if (file.type !== "chunk") continue;
      for (const id of file.moduleIds.filter(isThirdParty))
        dirs.add(packageDir(id));
    }
    const packages = [...dirs]
      .map(readPackage)
      .sort((a, b) => a.name.localeCompare(b.name));
    // Some of the SDK's packages leave their licence file out of npm. They
    // take the file of another package from their repository, which has the
    // same licence.
    for (const p of packages) {
      p.licenceText ??= packages.find(
        (other) => other.repository === p.repository && other.licenceText,
      )?.licenceText;
      if (!p.licenceText) throw new Error(`${p.name} has no licence file`);
    }
    this.emitFile({
      type: "asset",
      fileName: NOTICES,
      source: noticesSource(packages),
    });
  },
});

// Every module of the package but `client.ts`, which its exports hide, is an
// entry, at the path that the exports give. Config files aren't modules.
const entries = fs.globSync("**/*.ts", {
  cwd: import.meta.dirname,
  exclude: [
    "node_modules/**",
    "dist/**",
    "**/*.d.ts",
    "*.config.ts",
    "client.ts",
  ],
});

export default defineConfig({
  input: Object.fromEntries(entries.map((f) => [f.replace(/\.ts$/, ""), f])),
  platform: "node",
  // The SDK's packages give their ES modules in `module` and their CommonJS
  // in `main`. Only the ES modules can be tree-shaken.
  resolve: { mainFields: ["module", "main"] },
  external: [/^@notation\/blueprints-core(\/|$)/],
  plugins: [notices()],
  output: {
    dir: "dist",
    format: "esm",
    // The shared chunks aren't entries. The package's exports hide
    // `./chunks/*`, which `./*` would otherwise give.
    chunkFileNames: "chunks/[name]-[hash].js",
    minify: true,
    postBanner: (chunk) =>
      chunk.moduleIds.some(isThirdParty)
        ? `/*! This file bundles third-party code, such as the AWS SDK for JavaScript v3, under the Apache License 2.0 and other licences. The build has modified it by bundling and minifying it. See ${NOTICES} in the package's dist for the licences and notices. */`
        : "",
  },
});
