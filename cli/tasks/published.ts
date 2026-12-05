import { execFileSync } from "node:child_process";
import { defineTask } from "@pokit/core";
import { z } from "zod";
import { workspaceDependencies } from "../lib/files/packages.ts";

const isPublished = (name: string, version: string) => {
  try {
    execFileSync("npm", ["view", `${name}@${version}`, "version"], {
      stdio: ["ignore", "pipe", "ignore"],
    });
    return true;
  } catch {
    return false;
  }
};

// A package depends on the versions of its workspace dependencies, so those
// have to be on the registry before it is published. pok's release runs the
// groups one at a time and doesn't order them. The order is
// `@notation/blueprints-schema`, then `@notation/blueprints-core`, then the
// provider packages.
export const checkDependenciesPublishedTask = defineTask({
  label: "Check that the package's workspace dependencies are published",
  params: z.object({
    /** The package's directory, such as `blueprints/cloudflare`. */
    dir: z.string(),
  }),
  run: async (_r, { reporter, params }) => {
    const { name, dependencies } = workspaceDependencies(params.dir);
    const missing = dependencies.filter((d) => !isPublished(d.name, d.version));
    if (missing.length > 0) {
      const list = missing.map((d) => `${d.name}@${d.version}`).join(", ");
      throw new Error(
        `${name} depends on ${list}, and the registry doesn't have it. Release the dependencies first with \`pok version\` and \`pok publish\`.`,
      );
    }
    const list = dependencies.map((d) => `${d.name}@${d.version}`);
    reporter.success(
      list.length > 0
        ? `Published: ${list.join(", ")}`
        : `${name} has no workspace dependencies`,
    );
  },
});
