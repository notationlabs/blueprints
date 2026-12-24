import type { Blueprint, Field } from "../../../schema/index.d.ts";
import type { JsonObject } from "../../utils/json.ts";

type Marks = { notes: number; conflicts: number; rejected: number };

const LISTED = ["fields", "calls", "operations", "errors"];
const HIDDEN = ["$schema", "id", "version", "provider", "service", "name"];
const ROOT = [...HIDDEN, "title", "summary", "sources", "tests"];

/** Counts what a reader of `value` could miss, except in its nested fields. */
function count(value: unknown): Marks {
  const marks = { notes: 0, conflicts: 0, rejected: 0 };
  if (!value || typeof value !== "object") return marks;
  for (const [key, child] of Object.entries(value)) {
    if (key === "fields") continue;
    const length = Array.isArray(child) ? child.length : 0;
    if (key === "notes") marks.notes += length;
    if (key === "conflicts") marks.conflicts += length;
    if (key === "rejectedInputs") marks.rejected += length;
    const inner = count(child);
    marks.notes += inner.notes;
    marks.conflicts += inner.conflicts;
    marks.rejected += inner.rejected;
  }
  return marks;
}

function line(...parts: (string | false | undefined)[]) {
  return parts.filter(Boolean).join(" ");
}

function withMarks(label: string, value: unknown) {
  const { notes, conflicts, rejected } = count(value);
  return line(
    label,
    notes > 0 && `!${notes}`,
    conflicts > 0 && `?${conflicts}`,
    rejected > 0 && `x${rejected}`,
  );
}

function fieldLines(fields: Field[], depth = 0): string[] {
  return fields.flatMap((field) => [
    "  ".repeat(depth) +
      withMarks(
        line(
          field.name,
          field.type,
          field.role,
          !!field.requiredBy?.length && "required",
          !!field.requiredWhen && "requiredWhen",
          field.createOnly && "createOnly",
          field.neverReturned && "neverReturned",
          field.sensitive && "sensitive",
        ),
        field,
      ),
    ...fieldLines(field.fields ?? [], depth + 1),
  ]);
}

function operationLine(operation: Blueprint["operations"][number]) {
  const steps = operation.steps.map((step) =>
    line(
      step.oneOfCalls.join(" or "),
      step.poll && `then wait for ${step.poll.field}`,
      !!step.when && "(conditional)",
    ),
  );
  return withMarks(`${operation.name}: ${steps.join("; ")}`, operation);
}

/** The errors with the same code share a line, as `--error` opens them all. */
function errorLines(errors: NonNullable<Blueprint["errors"]>) {
  const byCode = new Map<string, unknown[]>();
  for (const error of errors) {
    const code = error.code ?? "(no code)";
    byCode.set(code, [...(byCode.get(code) ?? []), error]);
  }
  return [...byCode].map(([code, same]) => withMarks(code, same)).join(", ");
}

/**
 * Lists the parts of a blueprint without their contents, and marks the parts
 * that have notes, disputed claims or rejected inputs.
 */
export function outlineBlueprint(blueprint: Blueprint) {
  const { id, version, summary, errors } = blueprint;
  const others = Object.entries(blueprint as unknown as JsonObject)
    .filter(([key]) => ![...LISTED, ...ROOT].includes(key))
    .map(([key, value]) =>
      withMarks(key + (Array.isArray(value) ? `(${value.length})` : ""), value),
    );
  return [
    `${id} ${version}`,
    ...(summary ? [summary] : []),
    "",
    "An outline. !2 marks 2 notes, ?2 marks 2 disputed claims and x2 marks 2 rejected inputs. Open an item to read them.",
    `Run pok show ${id} with --field PATH, --call NAME, --error CODE, --operation NAME or a section name. --full shows everything.`,
    "A path has [] after a list or map, such as rules[].allowed.",
    "",
    "Fields",
    ...fieldLines(blueprint.fields),
    "",
    "Calls",
    ...blueprint.calls.map((call) => withMarks(call.name, call)),
    "",
    "Operations",
    ...blueprint.operations.map(operationLine),
    ...(errors?.length ? ["", "Errors", errorLines(errors)] : []),
    ...(others.length ? ["", "Other sections", others.join(", ")] : []),
  ].join("\n");
}
