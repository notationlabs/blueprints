import { z } from "zod";
import { defineCommand } from "@pokit/core";
import { writeClientsTask } from "../tasks/clients.ts";

export const command = defineCommand({
  label: "Generate the client beside each blueprint",
  context: {
    scope: {
      from: "flag",
      schema: z.string().optional(),
      description:
        "Limit to one service or resource ID. Omit for the whole repository.",
    },
  },
  run: async (r, { context: { scope } }) => {
    await r.run(writeClientsTask(scope));
  },
});
