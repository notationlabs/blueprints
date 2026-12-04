import { readJson } from "../../utils/json.ts";

export const SCHEMA = "schema/blueprint.schema.json";
export const TYPES = "schema/index.d.ts";
const PACKAGE = "schema/package.json";

/** The schema package's name and version. */
export function schemaPackage(): { name: string; version: string } {
  const { name, version } = readJson(PACKAGE);
  return { name, version };
}

/** Why the package's version isn't the schema's version, if it isn't. */
export function versionMismatch(): string | undefined {
  const schema = readJson(SCHEMA).version;
  const pkg = readJson(PACKAGE).version;
  if (pkg === schema) return undefined;
  return `${PACKAGE} has version ${pkg}, but ${SCHEMA} has version ${schema}. Give the package the schema's version.`;
}
