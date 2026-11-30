import { defineConfig } from "@pokit/core";
import { release } from "pok-plugins";

export default defineConfig({
  commandsDir: "./cli/commands",
  appName: "blueprints",
  plugins: [
    release({
      packages: {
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
    }),
  ],
});
