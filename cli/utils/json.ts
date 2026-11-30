import fs from "node:fs";

export type JsonObject = Record<string, any>;

/**
 * Calls `visit` on each object in a JSON value, outermost first, with its
 * pointer, such as `fields[0].required[1]`.
 */
export function walkObjects(
  value: unknown,
  visit: (object: JsonObject, pointer: string) => void,
  pointer = "",
) {
  if (!value || typeof value !== "object") return;
  if (Array.isArray(value)) {
    value.forEach((item, index) =>
      walkObjects(item, visit, `${pointer}[${index}]`),
    );
    return;
  }
  visit(value as JsonObject, pointer);
  for (const [key, child] of Object.entries(value)) {
    walkObjects(child, visit, pointer ? `${pointer}.${key}` : key);
  }
}

/** The value at a dotted path, such as `reuseDelay.seconds`, or undefined. */
export function getPath(object: JsonObject, dotted: string): unknown {
  return dotted.split(".").reduce<any>((value, key) => value?.[key], object);
}

export function readJson(filePath: string): any {
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}
