import fs from "node:fs";
import { compile, type JSONSchema } from "json-schema-to-typescript";
import * as prettier from "prettier";

export const SCHEMA = "schema/blueprint.schema.json";
export const TYPES = "schema/index.d.ts";
const PACKAGE = "schema/package.json";

const readJson = (file: string) => JSON.parse(fs.readFileSync(file, "utf8"));

/** Why the package's version isn't the schema's version, if it isn't. */
export function versionMismatch(): string | undefined {
  const schema = readJson(SCHEMA).version;
  const pkg = readJson(PACKAGE).version;
  if (pkg === schema) return undefined;
  return `${PACKAGE} has version ${pkg}, but ${SCHEMA} has version ${schema}. Give the package the schema's version.`;
}

// json2ts turns an object with `allOf` into an untyped object. The schema uses
// `allOf` only for rules between properties, which don't change the types.
// json2ts doesn't read `unevaluatedProperties`, so it is renamed. json2ts
// makes a new copy of a type for each `$ref` that has a `description` beside
// it, so only the `$ref` is kept. An `anyOf` or `oneOf` whose branches only
// list required keys is a rule too. The other branches are closed, as their
// parent is, so that json2ts doesn't let them take any key.
const onlyRequired = (branches: object[]) =>
  branches.every((branch) => Object.keys(branch).join() === "required");
function withoutRules(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(withoutRules);
  if (!value || typeof value !== "object") return value;
  if ("$ref" in value) return { $ref: value.$ref };
  return Object.fromEntries(
    Object.entries(value)
      .filter(([key]) => key !== "allOf" && key !== "not")
      .filter(
        ([key, child]) =>
          !(key === "anyOf" || key === "oneOf") || !onlyRequired(child),
      )
      .map(([key, child]) =>
        key === "oneOf" || key === "anyOf"
          ? [
              key,
              child.map((branch: Record<string, unknown>) =>
                branch.properties && !("additionalProperties" in branch)
                  ? { ...branch, additionalProperties: false }
                  : branch,
              ),
            ]
          : [key, child],
      )
      .map(([key, child]) =>
        key === "unevaluatedProperties"
          ? ["additionalProperties", child]
          : [key, withoutRules(child)],
      ),
  );
}

/** The types of a blueprint, generated from the schema. */
export async function schemaTypes(): Promise<string> {
  const schema = readJson(SCHEMA);
  const types = await compile(withoutRules(schema) as JSONSchema, "Blueprint", {
    bannerComment: `/* Generated from blueprint.schema.json ${schema.version} by \`pok types\`. */`,
  });
  return prettier.format(types, {
    ...(await prettier.resolveConfig(TYPES)),
    filepath: TYPES,
  });
}
