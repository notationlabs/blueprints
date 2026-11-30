import type { Blueprint } from "../../../schema/index.d.ts";
import { listOperations } from "../providers/index.ts";
import { readBlueprints } from "../files/blueprints.ts";
import {
  type Exclusion,
  listServiceIds,
  readService,
  serviceIdOf,
  servicePath,
} from "../files/services.ts";

type BlueprintCalls = { id: string; operations: string[] };

export type Coverage = {
  /** The service id, such as `aws/logs`. */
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
  const blueprints = Map.groupBy(
    readBlueprints().map(({ blueprint }) => blueprint),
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

// An OpenAPI path parameter's name has no meaning, and two documents can give
// the same parameter different names.
const operationKey = (operation: string) =>
  operation.replace(/\{[^}]*\}/g, "{}");

// Each operation is accounted for by a blueprint's calls or by the service's
// exclusions. Each called or excluded operation must be in the provider's
// model, and an operation can be excluded only once and only when no blueprint
// calls it.
function account(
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
    ...blueprints.flatMap((bp) =>
      bp.operations
        .filter((operation) => !inModel.has(operationKey(operation)))
        .map(
          (operation) =>
            `${bp.id} calls an operation that the provider's list doesn't have: ${operation}`,
        ),
    ),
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
