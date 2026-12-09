import { randomUUID } from "node:crypto";
import { accountId, workers } from "../helpers.ts";

export * from "../helpers.ts";

/** A version of a deployment, with the share of the traffic that it gets. */
export type Split = { version_id: string; percentage?: number };

/**
 * Creates a deployment of the Worker. The input is cast, so that a test can
 * send what the client's types refuse, such as a version without a
 * percentage; the client sends `versions` as given.
 */
export function createDeployment(
  scriptName: string,
  versions: Split[],
  extra: Record<string, unknown> = {},
) {
  return workers.createDeployment({
    account_id: accountId,
    script_name: scriptName,
    strategy: "percentage",
    versions,
    ...extra,
  } as never);
}

/** All of a version's traffic. */
export const all = (versionId: string): Split[] => [
  { version_id: versionId, percentage: 100 },
];

export function getDeployment(scriptName: string, deploymentId: string) {
  return workers.getDeployment({
    account_id: accountId,
    script_name: scriptName,
    deployment_id: deploymentId,
  });
}

export function deleteDeployment(scriptName: string, deploymentId: string) {
  return workers.deleteDeployment({
    account_id: accountId,
    script_name: scriptName,
    deployment_id: deploymentId,
  });
}

/** The Worker's deployments, latest first, from the first page. */
export async function deploymentsOf(scriptName: string) {
  const { result } = await workers.listDeployments({
    account_id: accountId,
    script_name: scriptName,
  });
  return result.deployments;
}

/** A v4 UUID that no deployment or version has. */
export const unknownId = () => randomUUID();
