import type { Blueprint, ErrorRef } from "../../../schema/index.d.ts";
import { type NestedField, nestedFields } from "../queries/fields.ts";
import type { BlueprintFile } from "../files/blueprints.ts";

/** A blueprint with the indexes that the checks look names up in. */
export type Subject = {
  filePath: string;
  blueprint: Blueprint;
  fields: NestedField[];
  callNames: Set<string>;
  fieldPaths: Set<string>;
  errorKeys: Set<string>;
};

/** A check of one blueprint, which returns its errors. `all` is every blueprint. */
export type Check = (subject: Subject, all: Subject[]) => string[];

export const errorKey = (ref: ErrorRef) => JSON.stringify([ref.code, ref.kind]);

export function toSubject({ filePath, blueprint }: BlueprintFile): Subject {
  const fields = nestedFields(blueprint.fields);
  return {
    filePath,
    blueprint,
    fields,
    callNames: new Set(blueprint.calls.map((call) => call.name)),
    fieldPaths: new Set(fields.map((f) => f.path)),
    errorKeys: new Set(blueprint.errors.map(errorKey)),
  };
}
