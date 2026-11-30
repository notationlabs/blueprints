import type { Blueprint } from "../../../schema/index.d.ts";
import { idFromPath } from "../files/blueprints.ts";
import { committedBlueprint } from "../files/git.ts";
import type { Check } from "./subject.ts";

export const idMatchesPath: Check = ({ filePath, blueprint }) => {
  const pathId = idFromPath(filePath);
  if (blueprint.id === pathId) return [];
  return [`id is ${blueprint.id}, but the file's path gives ${pathId}`];
};

export const idIsUnique: Check = ({ filePath, blueprint }, all) => {
  const first = all.find((other) => other.blueprint.id === blueprint.id)!;
  if (first.filePath === filePath) return [];
  return [`id ${blueprint.id} is also the id of ${first.filePath}`];
};

const withoutVersionAndDates = (blueprint: Blueprint) =>
  JSON.stringify(blueprint, (key, value) =>
    key === "version" || key === "verifiedAt" || key === "$schema"
      ? undefined
      : value,
  );

export const versionIsBumped: Check = ({ filePath, blueprint }) => {
  const committed = committedBlueprint(filePath);
  if (!committed || committed.version !== blueprint.version) return [];
  if (withoutVersionAndDates(committed) === withoutVersionAndDates(blueprint)) {
    return [];
  }
  return [
    `changed since the last commit, but version is still ${blueprint.version}`,
  ];
};
