import { z } from "zod";
import { blueprint } from "../../../schema/blueprint.ts";
import { writeRules } from "../../../schema/rules.ts";
import { formatAs } from "../../utils/prettier.ts";
import { readJson, type JsonObject } from "../../utils/json.ts";
import { PACKAGE, SCHEMA, TYPES } from "../files/schema.ts";
import type { Blueprint } from "../../../schema/index.d.ts";

/**
 * The blueprint schema as JSON schema, with the package's version, which the
 * release bumps in both files.
 */
function jsonSchema(): JsonObject {
  const { $schema, title, description, ...rest } = z.toJSONSchema(blueprint, {
    override: writeRules,
  });
  const { version } = readJson(PACKAGE);
  return { $schema, version, title, description, ...rest };
}

// The types are printed from the JSON schema, which has only the keywords
// below, rather than from zod's own types, so that the package's consumers
// don't need zod. A schema's `allOf` holds rules between its properties, which
// the types leave out.

const docs = (schema: JsonObject, indent = "") =>
  schema.description
    ? `${indent}/**\n${schema.description
        // A `*/` in the description would end the comment.
        .replaceAll("*/", "*\\/")
        .split("\n")
        .map((line: string) => `${indent} * ${line}`)
        .join("\n")}\n${indent} */\n`
    : "";

const typeName = (ref: string) => {
  const id = ref.replace("#/$defs/", "");
  return id[0]!.toUpperCase() + id.slice(1);
};

function objectType(schema: JsonObject, indent: string): string {
  if (schema.additionalProperties !== false) {
    throw new Error(
      `An object type has to be closed: ${JSON.stringify(schema)}`,
    );
  }
  const required = new Set<string>(schema.required ?? []);
  const inner = `${indent}  `;
  const properties = Object.entries<JsonObject>(schema.properties ?? {}).map(
    ([key, property]) =>
      `${docs(property, inner)}${inner}${key}${required.has(key) ? "" : "?"}: ${type(property, inner)};\n`,
  );
  return `{\n${properties.join("")}${indent}}`;
}

function type(schema: JsonObject, indent = ""): string {
  if (schema.$ref) return typeName(schema.$ref);
  if ("const" in schema) return JSON.stringify(schema.const);
  const branches = schema.anyOf ?? schema.oneOf;
  if (branches) {
    return branches
      .map((branch: JsonObject) => type(branch, indent))
      .join(" | ");
  }
  switch (schema.type) {
    case "string":
    case "boolean":
    case "null":
      return schema.type;
    case "number":
    case "integer":
      return "number";
    case "object":
      return objectType(schema, indent);
    case "array": {
      const item = type(schema.items, indent);
      const items = item.includes(" | ") ? `(${item})[]` : `${item}[]`;
      return schema.minItems === 1 ? `[${item}, ...${items}]` : items;
    }
  }
  throw new Error(`No type for the schema ${JSON.stringify(schema)}`);
}

function declaration(name: string, schema: JsonObject) {
  return schema.type === "object"
    ? `${docs(schema)}export interface ${name} ${type(schema)}\n`
    : `${docs(schema)}export type ${name} = ${type(schema)};\n`;
}

// tsc fails when the printed types don't take the values that zod's take, or
// when one has an optional property that the other doesn't. Taking the same
// values leaves out optional properties, so `Same` also compares the types
// with every property made required. tsc's strict equality would do both, but
// it tells apart identical object types, such as an object literal and an
// alias of the same object, when they're inside an array of a property.
type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
type Filled<T> = T extends object ? { [K in keyof T]-?: Filled<T[K]> } : T;
type Zod = z.infer<typeof blueprint>;
true satisfies Same<Blueprint, Zod>;
true satisfies Same<Filled<Blueprint>, Filled<Zod>>;

/** The text of index.d.ts: a type for the blueprint and each definition. */
function schemaTypes(schema: JsonObject): Promise<string> {
  const { $defs = {}, ...root } = schema;
  const types = [
    "/* Generated from schema/blueprint.ts by `pok schema`. */\n",
    declaration(root.title, root),
    ...Object.entries<JsonObject>($defs).map(([id, schema]) =>
      declaration(typeName(id), schema),
    ),
  ];
  return formatAs(TYPES, types.join("\n"));
}

/** The files that `pok schema` writes, with their text. */
export async function schemaFiles() {
  const schema = jsonSchema();
  return [
    { file: SCHEMA, text: await formatAs(SCHEMA, JSON.stringify(schema)) },
    { file: TYPES, text: await schemaTypes(schema) },
  ];
}
