import { execFileSync } from "node:child_process";
import { defineTask } from "@pokit/core";
import { z } from "zod";
import { workspaceDependencies } from "../lib/files/packages.ts";

// `npm view` reads the packument (`/<name>`), which sits behind a CDN with a
// 5-minute max-age, so a copy cached before a release keeps reporting the
// version as missing for a while after it lands. The per-version document
// with a unique query string bypasses that cache.
const isPublished = async (name: string, version: string) => {
  const url = `https://registry.npmjs.org/${name.replace("/", "%2f")}/${version}?t=${Date.now()}`;
  try {
    const res = await fetch(url, { cache: "no-store" });
    if (res.ok) return true;
    if (res.status === 404) return false;
  } catch {}
  // Non-404 failures, such as a network error, fall back to npm.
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
// have to be on the registry before it is published. `pok publish` releases
// the groups in the order of pok.config.ts: `@notation/blueprints-schema`,
// then `@notation/blueprints-core`, then the provider packages.
export const checkDependenciesPublishedTask = defineTask({
  label: "Check that the package's workspace dependencies are published",
  params: z.object({
    /** The package's directory, such as `blueprints/cloudflare`. */
    dir: z.string(),
  }),
  run: async (_r, { reporter, params }) => {
    const { name, dependencies } = workspaceDependencies(params.dir);
    const published = await Promise.all(
      dependencies.map((d) => isPublished(d.name, d.version)),
    );
    const missing = dependencies.filter((_, i) => !published[i]);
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
