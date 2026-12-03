import fs from "node:fs";
import { defineTask } from "@pokit/core";
import { clients } from "../lib/writers/clients.ts";

const BANNER = /^\/\/ Generated from \S+ by `pok generate`\. Do not edit\.$/;

const read = (filePath: string) =>
  fs.existsSync(filePath) ? fs.readFileSync(filePath, "utf8") : undefined;

// The files that have the banner of a generated client but no blueprint.
function orphans(generated: Map<string, string>) {
  return fs
    .globSync("blueprints/*/*/*.ts", {
      exclude: ["blueprints/dist/**", "blueprints/node_modules/**"],
    })
    .filter(
      (filePath) =>
        !generated.has(filePath) &&
        BANNER.test(fs.readFileSync(filePath, "utf8").split("\n")[0]!),
    );
}

// An error that lists the blueprints whose clients can't be generated.
function failure(failed: Map<string, string>) {
  const lines = [...failed].map(
    ([filePath, message]) => `  - ${filePath}: ${message}`,
  );
  return new Error(
    `Can't generate the clients of these blueprints. Run \`pok check\` for their errors.\n${lines.join("\n")}`,
  );
}

export const writeClientsTask = defineTask({
  label: "Generate the clients",
  run: async (_r, { reporter }) => {
    const { generated, failed } = await clients();
    for (const [filePath, source] of generated) {
      if (read(filePath) !== source) fs.writeFileSync(filePath, source);
    }
    reporter.success(`Wrote ${generated.size} clients`);
    if (failed.size > 0) throw failure(failed);
  },
});

export const checkClientsTask = defineTask({
  label: "Check the clients",
  run: async (_r, { reporter }) => {
    const { generated, failed } = await clients();
    if (failed.size > 0) throw failure(failed);
    const stale = [...generated].filter(
      ([filePath, source]) => read(filePath) !== source,
    );
    if (stale.length > 0) {
      throw new Error(
        `Out of date with their blueprints: ${stale.map(([p]) => p).join(", ")}. Run \`pok generate\`.`,
      );
    }
    const extra = orphans(generated);
    if (extra.length > 0) {
      throw new Error(
        `Generated clients with no blueprint: ${extra.join(", ")}. Delete them.`,
      );
    }
    reporter.success("The clients match the blueprints");
  },
});
