import { randomBytes } from "node:crypto";
import {
  code,
  createVersion,
  createWorker,
  doBinding,
  live,
  modules,
  settledNamespaces,
  workerName,
} from "../workers/helpers.ts";
import { accountId, settle } from "../helpers.ts";

export { accountId, errorsOf, failure, settle } from "../helpers.ts";
export { expectError } from "../../helpers.ts";
export { removeWorkers } from "../workers/helpers.ts";

/** A name for an application that a test creates. */
export function applicationName(label: string): string {
  return `bp-${label}-${randomBytes(4).toString("hex")}`;
}

/**
 * Makes a Worker that hosts the Durable Object class `K`, and returns the ID
 * of K's namespace. With `containers`, the version lists K in its
 * `containers`, which makes the namespace container-enabled.
 */
export async function hostedNamespace(
  label: string,
  { containers = true }: { containers?: boolean } = {},
): Promise<{ worker: string; namespaceId: string }> {
  // A version with `containers` sometimes fails with 500 10013, an unknown
  // error, and the same request on a new Worker then succeeds.
  for (let attempt = 1; ; attempt++) {
    const worker = workerName(label);
    await createWorker(worker);
    const version = await settle(
      createVersion(worker, {
        ...modules(code("K")),
        exports: { K: live },
        ...(containers ? { containers: [{ class_name: "K" }] } : {}),
        bindings: [doBinding("K")],
      }),
    );
    if (!version.ok) {
      if (version.error.status === 500 && attempt < 4) continue;
      throw version.error;
    }
    const found = await settledNamespaces([worker], (f) => {
      if (!f[`${worker}:K`]) throw new Error("namespace not listed yet");
      if (containers && f[`${worker}:K`]!.use_containers !== true) {
        throw new Error("namespace not container-enabled yet");
      }
    });
    return { worker, namespaceId: found[`${worker}:K`]!.id };
  }
}
