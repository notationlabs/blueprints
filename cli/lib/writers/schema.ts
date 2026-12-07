import { z } from "zod";
import { blueprint } from "../../../schema/blueprint.ts";
import { formatAs } from "../../utils/prettier.ts";
import { readJson } from "../../utils/json.ts";
import { PACKAGE, SCHEMA, TYPES } from "../files/schema.ts";
import type { Blueprint } from "../../../schema/index.d.ts";

type JsonSchema = Record<string, any>;

/**
 * The blueprint schema as JSON schema, with the package's version, which the
 * release bumps in both files.
 */
function jsonSchema(): JsonSchema {
  const { $schema, title, description, ...rest } = z.toJSONSchema(blueprint, {
    target: "draft-2020-12",
  });
  const { version } = readJson(PACKAGE);
  return { $schema, version, title, description, ...rest };
}

/** The text of blueprint.schema.json. */
export async function schemaJson(): Promise<string> {
  return formatAs(SCHEMA, JSON.stringify(jsonSchema()));
}

// The types are printed from the JSON schema, which has only the keywords
// below, rather than from zod's own types, so that the package's consumers
// don't need zod. A schema's `allOf` holds rules between its properties, which
// the types leave out.

const docs = (schema: JsonSchema, indent = "") =>
  schema.description
    ? `${indent}/**\n${schema.description
        .split("\n")
        .map((line: string) => `${indent} * ${line}`)
        .join("\n")}\n${indent} */\n`
    : "";

const typeName = (ref: string) => {
  const id = ref.replace("#/$defs/", "");
  return id[0]!.toUpperCase() + id.slice(1);
};

function objectType(schema: JsonSchema, indent: string): string {
  if (schema.additionalProperties !== false) {
    throw new Error(
      `An object type has to be closed: ${JSON.stringify(schema)}`,
    );
  }
  const required = new Set<string>(schema.required ?? []);
  const inner = `${indent}  `;
  const properties = Object.entries<JsonSchema>(schema.properties ?? {}).map(
    ([key, property]) =>
      `${docs(property, inner)}${inner}${key}${required.has(key) ? "" : "?"}: ${type(property, inner)};\n`,
  );
  return `{\n${properties.join("")}${indent}}`;
}

function type(schema: JsonSchema, indent = ""): string {
  if (schema.$ref) return typeName(schema.$ref);
  if ("const" in schema) return JSON.stringify(schema.const);
  if (schema.anyOf) {
    return schema.anyOf
      .map((branch: JsonSchema) => type(branch, indent))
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
      return item.includes(" | ") ? `(${item})[]` : `${item}[]`;
    }
  }
  throw new Error(`No type for the schema ${JSON.stringify(schema)}`);
}

function declaration(name: string, schema: JsonSchema) {
  return schema.type === "object"
    ? `${docs(schema)}export interface ${name} ${type(schema)}\n`
    : `${docs(schema)}export type ${name} = ${type(schema)};\n`;
}

// tsc fails when the printed types don't take the values that zod's take.
type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
true satisfies Same<Blueprint, z.infer<typeof blueprint>>;

/** The text of index.d.ts: a type for the blueprint and each definition. */
export async function schemaTypes(): Promise<string> {
  const { $defs = {}, ...root } = jsonSchema();
  const types = [
    "/* Generated from schema/blueprint.ts by `pok schema`. */\n",
    declaration(root.title, root),
    ...Object.entries<JsonSchema>($defs).map(([id, schema]) =>
      declaration(typeName(id), schema),
    ),
  ];
  return formatAs(TYPES, types.join("\n"));
}
