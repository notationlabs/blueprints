import fs from "node:fs";
import { defineTask } from "@pokit/core";
import { clients } from "../lib/writers/clients.ts";

export const writeClientsTask = defineTask({
  label: "Generate the clients",
  run: async (_r, { reporter }) => {
    const generated = await clients();
    for (const [filePath, source] of generated) {
      fs.writeFileSync(filePath, source);
    }
    reporter.success(`Wrote ${generated.size} clients`);
  },
});

export const checkClientsTask = defineTask({
  label: "Check the clients",
  run: async (_r, { reporter }) => {
    const stale = [...(await clients())].filter(
      ([filePath, source]) =>
        !fs.existsSync(filePath) ||
        fs.readFileSync(filePath, "utf8") !== source,
    );
    if (stale.length > 0) {
      throw new Error(
        `Out of date with their blueprints: ${stale.map(([p]) => p).join(", ")}. Run \`pok generate\`.`,
      );
    }
    reporter.success("The clients match the blueprints");
  },
});
