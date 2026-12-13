import type { StandardSchemaV1 } from "@standard-schema/spec";
import type { Blueprint } from "@notation/blueprints-schema";
import { blueprint as schema } from "./blueprint.schema.ts";

// Typed as a Standard Schema rather than as the zod schema, so that the
// package can change the library that validates without changing its API.

/**
 * Validates a blueprint, such as one parsed from a blueprint's JSON file:
 * `blueprint["~standard"].validate(value)` returns the blueprint or the issues
 * that make it invalid. A library that takes a Standard Schema accepts it too.
 */
export const blueprint: StandardSchemaV1<unknown, Blueprint> = schema;
