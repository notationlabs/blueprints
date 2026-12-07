import { defineCommand } from "@pokit/core";
import { z } from "zod";
import { checkDependenciesPublishedTask } from "../tasks/published.ts";

export const command = defineCommand({
  label: "Check that a package's workspace dependencies are published",
  context: {
    dir: {
      from: "flag",
      schema: z.string(),
      description: "The package's directory, such as blueprints/cloudflare",
    },
  },
  run: async (r, { context }) => {
    await r.run(checkDependenciesPublishedTask, { dir: context.dir });
  },
});
