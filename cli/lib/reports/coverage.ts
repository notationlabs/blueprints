import type { Blueprint } from "../../../schema/index.d.ts";
import { listOperations } from "../providers/index.ts";
import { operationKey } from "../queries/calls.ts";
import { idFromPath, listBlueprintFiles } from "../files/blueprints.ts";
import { readJson } from "../../utils/json.ts";
import {
  type Exclusion,
  listServiceIds,
  readService,
  serviceIdOf,
  servicePath,
} from "../files/services.ts";

export type BlueprintCalls = {
  id: string;
  operations: string[];
  /** Call names marked `missingFromApiModel` because they are absent from the provider's API model. */
  missingFromApiModel: string[];
};

export type Coverage = {
  /** The service id, such as `aws/cloudwatch-logs`. */
  id: string;
  operations: string[];
  blueprints: BlueprintCalls[];
  excluded: Exclusion[];
  unaccounted: string[];
  problems: string[];
};

/**
 * For each service, the provider's operations that are in a blueprint's
 * `calls`, the ones the service file excludes, and the ones that are neither.
 * A service is every service file, and every service that a blueprint's id
 * begins with. `only` limits the result to the services it names.
 */
export async function coverage(only: string[] = []): Promise<Coverage[]> {
  const files = listBlueprintFiles().filter(
    (file) => !only.length || only.includes(serviceIdOf(idFromPath(file))),
  );
  const blueprints = Map.groupBy(
    files.map((file): Blueprint => readJson(file)),
    (bp) => serviceIdOf(bp.id),
  );
  const ids = [...new Set([...listServiceIds(), ...blueprints.keys()])]
    .filter((id) => only.length === 0 || only.includes(id))
    .sort((a, b) => a.localeCompare(b));
  return Promise.all(
    ids.map((id) => serviceCoverage(id, blueprints.get(id) ?? [])),
  );
}

async function serviceCoverage(
  id: string,
  blueprints: Blueprint[],
): Promise<Coverage> {
  const calls = blueprints.map((bp) => ({
    id: bp.id,
    operations: bp.calls.map((call) => call.name),
    missingFromApiModel: bp.calls
      .filter((call) => call.missingFromApiModel)
      .map((call) => call.name),
  }));
  const service = readService(id);
  if (!service) {
    return {
      id,
      operations: [],
      blueprints: calls,
      excluded: [],
      unaccounted: [],
      problems: [`${servicePath(id)} does not exist`],
    };
  }
  const operations = (await listOperations(service.model)).sort();
  return {
    id,
    operations,
    blueprints: calls,
    excluded: service.excluded,
    ...account(operations, calls, service.excluded),
  };
}

/**
 * Computes coverage for a service by matching provider API operations against
 * blueprint calls and service exclusions. Reports problems when a call or
 * exclusion is missing from the provider model (unless marked
 * `missingFromApiModel`), when a `missingFromApiModel` call is present in the
 * model, or when an operation is excluded more than once or also called by a
 * blueprint.
 */
export function account(
  operations: string[],
  blueprints: BlueprintCalls[],
  exclusions: Exclusion[],
) {
  const inModel = new Set(operations.map(operationKey));
  const called = new Set(
    blueprints.flatMap((bp) => bp.operations.map(operationKey)),
  );
  const excluded = exclusions.flatMap((e) => e.operations);

  const problems = [
    ...blueprints.flatMap((bp) => {
      const missing = new Set(bp.missingFromApiModel.map(operationKey));
      return bp.operations.flatMap((operation) => {
        const key = operationKey(operation);
        if (missing.has(key) && inModel.has(key)) {
          return [
            `${bp.id} marks a call missingFromApiModel that the provider's list has: ${operation}`,
          ];
        }
        if (!missing.has(key) && !inModel.has(key)) {
          return [
            `${bp.id} calls an operation that the provider's list doesn't have: ${operation}`,
          ];
        }
        return [];
      });
    }),
    ...excluded.flatMap((operation, index) => {
      const key = operationKey(operation);
      const excludedBefore = excluded
        .slice(0, index)
        .some((earlier) => operationKey(earlier) === key);
      return [
        ...(inModel.has(key)
          ? []
          : [`excluded operation is not in the provider's list: ${operation}`]),
        ...(called.has(key) || excludedBefore
          ? [
              `excluded operation is in a blueprint's calls, or is excluded twice: ${operation}`,
            ]
          : []),
      ];
    }),
  ];

  const accounted = new Set([...called, ...excluded.map(operationKey)]);
  const unaccounted = operations.filter(
    (operation) => !accounted.has(operationKey(operation)),
  );
  return { unaccounted, problems };
}
