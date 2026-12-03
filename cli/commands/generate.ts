import { defineCommand } from "@pokit/core";
import { writeClientsTask } from "../tasks/clients.ts";

export const command = defineCommand({
  label: "Generate the client beside each blueprint",
  run: async (r) => {
    await r.run(writeClientsTask);
  },
});
