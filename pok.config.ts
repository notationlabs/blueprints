import { defineConfig } from "@pokit/core";
import { release } from "pok-plugins";

// The build of a package that depends on another package of the workspace
// runs `pok deps-published`. It fails when the version that the package
// depends on isn't on the registry, because pok doesn't order the groups.
// Release the schema, then core, then the providers.
const provider = (dir: string, name: string) => ({
  label: `@notation/blueprints-${name}`,
  tag: `blueprints-${name}@%s`,
  commit: `release: blueprints-${name}@%s`,
  packages: [
    // `pok check` fails when a client is out of date with its blueprint. The
    // build compiles the clients to `dist`, and the AWS package's build
    // bundles the AWS SDK in them. `pok check` builds core and the AWS package
    // too, to check them, but each release builds its package itself so that
    // what it publishes doesn't depend on what `pok check` runs.
    {
      file: `${dir}/package.json`,
      build: `pok check && pok deps-published --dir ${dir} && pnpm --filter @notation/blueprints-${name} build`,
    },
  ],
});

export default defineConfig({
  commandsDir: "./cli/commands",
  appName: "blueprints",
  plugins: [
    release({
      packages: {
        schema: {
          label: "@notation/blueprints-schema",
          tag: "blueprints-schema@%s",
          commit: "release: blueprints-schema@%s",
          packages: [
            // The package ships its files as they are committed. `pok check`
            // fails when the types are out of date with the schema.
            { file: "schema/package.json", build: "pok check" },
            // The schema's own version is bumped with the package's.
            { file: "schema/blueprint.schema.json", publish: false },
          ],
        },
        core: {
          label: "@notation/blueprints-core",
          tag: "blueprints-core@%s",
          commit: "release: blueprints-core@%s",
          packages: [
            {
              file: "core/package.json",
              build:
                "pok check && pok deps-published --dir core && pnpm --filter @notation/blueprints-core build",
            },
          ],
        },
        cloudflare: provider("blueprints/cloudflare", "cloudflare"),
        aws: provider("blueprints/aws", "aws"),
      },
    }),
  ],
});
