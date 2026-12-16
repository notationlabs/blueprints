import fs from "node:fs";
import { defineTask } from "@pokit/core";
import { idFromPath, readBlueprints } from "../lib/files/blueprints.ts";
import { awsPackageErrors } from "../lib/files/packages.ts";
import {
  BANNER,
  clients,
  blueprintSource,
  blueprintModulePath,
} from "../lib/writers/clients.ts";

const read = (filePath: string) =>
  fs.existsSync(filePath) ? fs.readFileSync(filePath, "utf8") : undefined;

// The files that have the banner of a generated module but no blueprint or
// service. A module that failed to generate keeps its file.
function orphans(generated: Map<string, string>, failed: Map<string, string>) {
  const modulePaths = new Set([...generated.keys(), ...failed.keys()]);
  return fs
    .globSync(["blueprints/*/*.ts", "blueprints/*/*/*.ts"], {
      exclude: ["blueprints/**/dist/**", "blueprints/**/node_modules/**"],
    })
    .filter(
      (filePath) =>
        !modulePaths.has(filePath) &&
        BANNER.test(fs.readFileSync(filePath, "utf8").split("\n")[0]!),
    );
}

// An error that lists the modules that can't be generated.
function failure(failed: Map<string, string>) {
  const lines = [...failed].map(
    ([filePath, message]) => `  - ${filePath}: ${message}`,
  );
  return new Error(`Can't generate these modules:\n${lines.join("\n")}`);
}

export const writeClientsTask = (scope?: string) =>
  defineTask({
    label: "Generate the clients",
    run: async (_r, { reporter }) => {
      const files = readBlueprints(scope);
      for (const file of files) {
        if (file.blueprint.id !== idFromPath(file.filePath))
          throw new Error("Blueprint ID does not match " + file.filePath);
      }
      if (scope?.split("/").length === 3) {
        const file = files[0]!;
        const target = blueprintModulePath(file.filePath);
        const source = await blueprintSource(file);
        if (read(target) !== source) fs.writeFileSync(target, source);
        reporter.success(
          "Generated " +
            target +
            " only. Run pok generate for the service client.",
        );
        return;
      }
      const { generated, failed } = await clients(files);
      if (scope && failed.size) throw failure(failed);
      for (const [filePath, source] of generated) {
        if (read(filePath) !== source) fs.writeFileSync(filePath, source);
      }
      reporter.success(`Wrote ${generated.size} modules`);
      const extra = scope ? [] : orphans(generated, failed);
      for (const filePath of extra) fs.rmSync(filePath);
      if (extra.length > 0) {
        reporter.success(
          `Deleted the generated modules that have no blueprint: ${extra.join(", ")}`,
        );
      }
      if (failed.size > 0) throw failure(failed);
    },
  });

export const checkClientsTask = defineTask({
  label: "Check the clients",
  run: async (_r, { reporter }) => {
    const files = readBlueprints();
    const { generated, failed } = await clients(files);
    if (failed.size > 0) throw failure(failed);
    const stale = [...generated].filter(
      ([filePath, source]) => read(filePath) !== source,
    );
    if (stale.length > 0) {
      throw new Error(
        `Out of date with their blueprints: ${stale.map(([p]) => p).join(", ")}. Run \`pok generate\`.`,
      );
    }
    const extra = orphans(generated, failed);
    if (extra.length > 0) {
      throw new Error(
        `Generated modules with no blueprint: ${extra.join(", ")}. Run \`pok generate\` to delete them.`,
      );
    }
    const packageErrors = awsPackageErrors(files);
    if (packageErrors.length > 0) {
      throw new Error(
        `The AWS services' packages don't fit their blueprints:\n${packageErrors.map((e) => `  - ${e}`).join("\n")}`,
      );
    }
    reporter.success("The clients match the blueprints");
  },
});
