import { defineConfig } from "@pokit/core";
import { release } from "pok-plugins";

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
        blueprints: {
          label: "@notation/blueprints",
          tag: "blueprints@%s",
          commit: "release: blueprints@%s",
          packages: [
            // `pok check` fails when a client is out of date with its
            // blueprint. `pok schema-published` fails when the schema version
            // that the package depends on isn't on the registry, because pok
            // doesn't release the schema group first. The build compiles the
            // clients to `dist`.
            {
              file: "blueprints/package.json",
              build:
                "pok check && pok schema-published && pnpm --filter @notation/blueprints build",
            },
          ],
        },
      },
    }),
  ],
});
