import { defineConfig } from "@pokit/core";
import { release } from "pok-plugins";
import { providerPackageDirs, readPackage } from "./cli/lib/files/packages.ts";

// The build of a package that depends on another package of the workspace
// runs `pok deps-published`, which fails when the version that the package
// depends on isn't on the registry. `pok publish` reads the groups'
// dependencies from their manifests and builds each group once the groups it
// depends on are on the registry: the schema, then core, then the providers
// at the same time.
//
// The group of the package in `dir`, keyed by the package's name without
// `@notation/blueprints-`, such as `aws-cloudwatch-logs`.
const group = (dir: string) => {
  const { name } = readPackage(dir);
  const tagName = name.replace(/^@notation\//, "");
  return [
    tagName.replace(/^blueprints-/, ""),
    {
      label: name,
      tag: `${tagName}@%s`,
      commit: `release: ${tagName}@%s`,
      packages: [
        // The build compiles the package to `dist`. `pok check` builds core
        // too, to check the providers' packages against it, but each release
        // builds its package itself so that what it publishes doesn't depend
        // on what `pok check` runs.
        {
          file: `${dir}/package.json`,
          build: `pok deps-published --dir ${dir} && pnpm --filter ${name} build`,
        },
      ],
    },
  ] as const;
};

export default defineConfig({
  commandsDir: "./cli/commands",
  appName: "blueprints",
  plugins: [
    release({
      // `pok changeset` records changes and `pok version` consumes them.
      changesets: true,
      // `pok check` fails when a client is out of date with its blueprint, or
      // the schema's types are out of date with schema/blueprint.schema.ts. It runs
      // once, before the builds, since it builds core, which would race the
      // builds that run at the same time.
      check: "pok check",
      packages: {
        schema: {
          label: "@notation/blueprints-schema",
          tag: "blueprints-schema@%s",
          commit: "release: blueprints-schema@%s",
          packages: [
            // The package ships its types and JSON schema as they are
            // committed. The build compiles its validation to `dist`.
            {
              file: "schema/package.json",
              build: "pnpm --filter @notation/blueprints-schema build",
            },
            // `pok version` gives the schema the package's version.
            { file: "schema/blueprint.schema.json", publish: false },
          ],
        },
        ...Object.fromEntries(["core", ...providerPackageDirs()].map(group)),
      },
    }),
  ],
});
