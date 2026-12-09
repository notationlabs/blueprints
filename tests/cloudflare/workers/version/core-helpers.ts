import { setTimeout as sleep } from "node:timers/promises";
import { accountId, workers } from "../helpers.ts";

/**
 * Runs `check` until it doesn't throw, and returns what it returned. A read
 * can lag a write by a few seconds: a version that was just created was once
 * not found, and `/versions/latest` once returned the version before it.
 */
export async function eventually<T>(
  check: () => Promise<T>,
  { tries = 15, wait = 2000 } = {},
): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await check();
    } catch (error) {
      if (attempt >= tries) throw error;
      await sleep(wait);
    }
  }
}

/** The ids of the Worker's versions, as `listVersions` orders them. */
export async function versionIds(worker: string): Promise<string[]> {
  const { result } = await workers.listVersions({
    account_id: accountId,
    worker_id: worker,
    per_page: 100,
  });
  return result.map((version) => version.id);
}

/** The Worker's deployments, as `listDeployments` orders them. */
export async function deployments(scriptName: string) {
  const { result } = await workers.listDeployments({
    account_id: accountId,
    script_name: scriptName,
  });
  return result.deployments;
}
