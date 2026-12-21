import { nestedFields } from "./fields.ts";
import type {
  Blueprint,
  Call,
  Field,
  Template,
} from "../../../schema/index.d.ts";

/** The placeholders that name the client's context, not a field. */
export const CONTEXT = new Set(["region", "account"]);

const TYPES: Record<string, "string" | "number"> = {
  string: "string",
  enum: "string",
  integer: "number",
  long: "number",
  number: "number",
};

/** The names in braces in a template's value, in order, each once. */
export const placeholders = (value: string) => [
  ...new Set([...value.matchAll(/\{([^{}]*)\}/g)].map((m) => m[1]!)),
];

/** A template with the blueprint whose fields its placeholders name. */
export type Form = Template & {
  /** The blueprint that lists the call. */
  owner: Blueprint;
  call: Call;
  path: string;
  /** The blueprint that `blueprintId` names, or the owner. */
  of: Blueprint | undefined;
};

/** Each template on the names that the calls of `blueprints` send. */
export function formsOf(blueprints: Blueprint[]): Form[] {
  return blueprints.flatMap((owner) =>
    owner.calls.flatMap((call) =>
      call.sends.flatMap((send) =>
        (send.template ?? []).map((template): Form => ({
          ...template,
          owner,
          call,
          path: send.path,
          of: template.blueprintId
            ? blueprints.find((b) => b.id === template.blueprintId)
            : owner,
        })),
      ),
    ),
  );
}

// The top-level field of `blueprint` that a placeholder names.
const fieldOf = (blueprint: Blueprint, name: string): Field | undefined =>
  blueprint.fields.find((f) => f.name === name);

/**
 * The problems of the templates of a call's name, such as a placeholder that
 * names no field. `service` is every blueprint of the call's service.
 */
export function templateProblems(
  blueprint: Blueprint,
  call: Call,
  service: Blueprint[],
): string[] {
  const problems: string[] = [];
  for (const ret of call.returns) {
    if ("template" in ret) {
      problems.push(
        `returns ${ret.path} with template, which only a path in sends has`,
      );
    }
  }
  for (const send of call.sends) {
    if (!("template" in send) || send.template === undefined) continue;
    const type =
      "field" in send
        ? nestedFields(blueprint.fields).find((f) => f.path === send.field)
            ?.field.type
        : send.type;
    if (type !== "string") {
      problems.push(
        `sends ${send.path} with template, a ${type ?? "non-string field"}. A template builds a string.`,
      );
    }
    if ("const" in send && send.const !== undefined) {
      problems.push(
        `sends ${send.path} with template and const. A name with a fixed value isn't built from fields.`,
      );
    }
    for (const template of send.template) {
      const at = `sends ${send.path} with the template ${template.builderFunction}`;
      const of = template.blueprintId
        ? service.find((b) => b.id === template.blueprintId)
        : blueprint;
      if (!of) {
        problems.push(
          `${at} of ${template.blueprintId}, which is no blueprint of the service`,
        );
        continue;
      }
      if (/[{}]/.test(template.value.replace(/\{[^{}]+\}/g, ""))) {
        problems.push(
          `${at}, whose value has a brace that doesn't enclose a placeholder`,
        );
      }
      for (const name of placeholders(template.value)) {
        if (CONTEXT.has(name)) continue;
        const field = fieldOf(of, name);
        if (!field) {
          problems.push(
            `${at}, whose placeholder {${name}} names no top-level field of ${of.id}, nor region or account`,
          );
        } else if (!TYPES[field.type]) {
          problems.push(
            `${at}, whose placeholder {${name}} names a field of type ${field.type}. A placeholder names a string, enum or number.`,
          );
        }
      }
    }
  }
  return problems;
}

/**
 * The functions that build the templates of a service, by name. Throws when
 * two templates with the same function differ.
 */
export function templateFunctions(blueprints: Blueprint[]) {
  const functions = new Map<string, Form & { calls: string[] }>();
  for (const form of formsOf(blueprints)) {
    const seen = functions.get(form.builderFunction);
    if (!seen) {
      functions.set(form.builderFunction, { ...form, calls: [form.call.name] });
      continue;
    }
    if (seen.value !== form.value || seen.of !== form.of) {
      throw new Error(
        `the template ${form.builderFunction} of ${form.call.name}'s ${form.path} differs from the one of ${seen.call.name}'s ${seen.path}. A function builds one form.`,
      );
    }
    if (!seen.calls.includes(form.call.name)) seen.calls.push(form.call.name);
  }
  return functions;
}

/** The TypeScript type of the value of a template's placeholder. */
export function placeholderType(of: Blueprint, name: string) {
  if (CONTEXT.has(name)) return "string";
  return TYPES[fieldOf(of, name)?.type ?? ""] ?? "string";
}
