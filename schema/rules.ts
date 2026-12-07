import { z } from "zod";

/**
 * A rule that zod's types can't state, such as one between an object's
 * properties, written in the JSON schema keywords that state it. The JSON
 * schema carries the rule as it is, for editors, and validation checks it with
 * `holds`. The rule's `description` is the message of a value that breaks it.
 */
export type Rule = {
  description?: string;
  required?: string[];
  dependentRequired?: Record<string, string[]>;
  minProperties?: number;
  properties?: Record<string, Rule>;
  const?: unknown;
  pattern?: string;
  uniqueItems?: true;
  not?: Rule;
  anyOf?: Rule[];
  oneOf?: Rule[];
  if?: Rule;
  then?: Rule;
  else?: Rule;
};

const isObject = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);

/**
 * Whether `value` is valid against `rule`, as a JSON schema validator would
 * decide. A keyword that applies to another type of value holds, as in JSON
 * schema.
 */
export function holds(rule: Rule, value: unknown): boolean {
  const has = (key: string) => isObject(value) && key in value;
  const checks: boolean[] = [
    !isObject(value) || (rule.required ?? []).every(has),
    Object.entries(rule.dependentRequired ?? {}).every(
      ([key, needed]) => !has(key) || needed.every(has),
    ),
    rule.minProperties === undefined ||
      !isObject(value) ||
      Object.keys(value).length >= rule.minProperties,
    Object.entries(rule.properties ?? {}).every(
      ([key, child]) => !has(key) || holds(child, (value as any)[key]),
    ),
    !("const" in rule) || JSON.stringify(value) === JSON.stringify(rule.const),
    rule.pattern === undefined ||
      typeof value !== "string" ||
      new RegExp(rule.pattern, "u").test(value),
    !rule.uniqueItems ||
      !Array.isArray(value) ||
      new Set(value.map((item) => JSON.stringify(item))).size === value.length,
    !rule.not || !holds(rule.not, value),
    !rule.anyOf || rule.anyOf.some((branch) => holds(branch, value)),
    !rule.oneOf ||
      rule.oneOf.filter((branch) => holds(branch, value)).length === 1,
    !rule.if ||
      (holds(rule.if, value)
        ? !rule.then || holds(rule.then, value)
        : !rule.else || holds(rule.else, value)),
  ];
  return checks.every(Boolean);
}

/**
 * The schema with `rules` added to its validation and, as `allOf`, to its
 * JSON schema, and with the metadata `meta`.
 */
export function withRules<T extends z.ZodType>(
  schema: T,
  meta: z.GlobalMeta,
  rules: (Rule & { description: string })[],
): T {
  return schema
    .superRefine((value, ctx) => {
      for (const rule of rules) {
        if (!holds(rule, value)) {
          ctx.addIssue({ code: "custom", message: rule.description });
        }
      }
    })
    .meta({ ...meta, allOf: rules });
}
