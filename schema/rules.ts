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
  additionalProperties?: Rule;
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
    !rule.additionalProperties ||
      !isObject(value) ||
      Object.entries(value).every(
        ([key, child]) =>
          Object.hasOwn(rule.properties ?? {}, key) ||
          holds(rule.additionalProperties!, child),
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

// The rules are kept out of the schema's metadata because `.describe()` and
// `.meta()` copy the metadata to the clone they return. A use of a definition
// such as `condition.describe(...)` would then repeat the rules beside its
// `$ref`.
const rulesOf = new WeakMap<z.ZodType, Rule[]>();

/**
 * Returns `schema` with the metadata `meta` and the `rules`. Parsing fails
 * with a rule's `description` for each rule that the value breaks, and
 * `z.toJSONSchema` writes the rules as the schema's `allOf` when its
 * `override` is `writeRules`.
 */
export function withRules<T extends z.ZodType>(
  schema: T,
  meta: z.GlobalMeta,
  rules: (Rule & { description: string })[],
): T {
  const ruled = schema
    .superRefine(
      (value, ctx) => {
        for (const rule of rules) {
          if (!holds(rule, value)) {
            ctx.addIssue({ code: "custom", message: rule.description });
          }
        }
      },
      // zod skips a refinement once the value has an issue, which would hide
      // a broken rule until the other issues are fixed. A JSON schema
      // validator reports both, so the rules are checked on any value of the
      // schema's own type, list or object. On a value of another type they
      // would fail spuriously: every `required` holds for a non-object, so a
      // `oneOf` over required keys fails.
      {
        when: ({ value }) =>
          schema._zod.def.type === "array"
            ? Array.isArray(value)
            : isObject(value),
      },
    )
    .meta(meta);
  rulesOf.set(ruled, rules);
  return ruled;
}

/** The `override` of `z.toJSONSchema` that writes the rules of `withRules`. */
export function writeRules({
  zodSchema,
  jsonSchema,
}: {
  zodSchema: unknown;
  jsonSchema: Record<string, unknown>;
}) {
  const rules = rulesOf.get(zodSchema as z.ZodType);
  if (rules) {
    jsonSchema.allOf = [...((jsonSchema.allOf as Rule[]) ?? []), ...rules];
  }
}
