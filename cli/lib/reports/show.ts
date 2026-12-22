import type { Blueprint, Citation, Test } from "../../../schema/index.d.ts";
import { walkObjects, type JsonObject } from "../../utils/json.ts";
import { nestedFields } from "../queries/fields.ts";

const WIDTH = 160;
const ENVELOPE = /^(success|errors|messages)(\[\]\.(code|message))?$/;
const SOURCES = ["source", "contradicts"];
const CITATIONS = ["provider", "thirdParty"];
const PROOF_KEYS = [...SOURCES, ...CITATIONS, "tests"];
const TEST_KEYS = ["path", "name", "verifiedAt"];

const hasOnly = (object: JsonObject, keys: string[]) =>
  Object.keys(object).every((key) => keys.includes(key));
const isObject = (value: unknown): value is JsonObject =>
  !!value && typeof value === "object" && !Array.isArray(value);

// A row with any other property, such as `text` or `field`, records a fact
// about this call, so it is always shown.
const isEnvelopeRow = (row: unknown) =>
  isObject(row) &&
  hasOnly(row, ["path", "type"]) &&
  typeof row.type === "string" &&
  ENVELOPE.test(row.path);

const isProof = (value: unknown): value is JsonObject =>
  isObject(value) &&
  Object.keys(value).length > 0 &&
  hasOnly(value, PROOF_KEYS) &&
  CITATIONS.every(
    (key) => value[key] === undefined || Array.isArray(value[key]),
  ) &&
  (value.tests === undefined ||
    (Array.isArray(value.tests) &&
      value.tests.length > 0 &&
      value.tests.every(
        (test) =>
          isObject(test) &&
          hasOnly(test, TEST_KEYS) &&
          TEST_KEYS.every((key) => typeof test[key] === "string"),
      )));

/** Gives each distinct value an ID, such as `T1`, in the order it is added. */
function ids<T>(prefix: string) {
  const entries = new Map<string, { id: string; value: T }>();
  return {
    add(value: T) {
      const key = JSON.stringify(value);
      const id = entries.get(key)?.id ?? prefix + (entries.size + 1);
      entries.set(key, { id, value });
      return id;
    },
    list: () => [...entries.values()],
  };
}

// Citations that differ only in their date are different evidence.
const citation = ({ path, name, verifiedAt }: Test) => ({
  path,
  name,
  verifiedAt,
});

/**
 * Splits `returns` into the rows to show and the runs of plain envelope rows.
 */
function splitRows(rows: unknown[]) {
  const parts: { envelope: boolean; rows: unknown[] }[] = [];
  for (const row of rows) {
    const envelope = isEnvelopeRow(row);
    const last = parts.at(-1);
    if (last?.envelope === envelope) last.rows.push(row);
    else parts.push({ envelope, rows: [row] });
  }
  return parts;
}

function* sourcesOf(proof: JsonObject) {
  for (const key of SOURCES)
    if (proof[key] !== undefined) yield [key, proof[key] as string] as const;
  for (const key of CITATIONS)
    for (const { url, location, basis } of (proof[key] ?? []) as Citation[])
      yield [key, JSON.stringify({ url, location, basis })] as const;
}

function references(blueprint: Blueprint) {
  const tests = ids<Test>("T");
  const sources = ids<string>("S");
  const envelopes = ids<unknown[]>("E");
  walkObjects(blueprint, (object) => {
    if (isProof(object.proof)) {
      for (const [, source] of sourcesOf(object.proof)) sources.add(source);
      for (const test of object.proof.tests ?? []) tests.add(citation(test));
    }
  });
  for (const call of blueprint.calls)
    for (const part of splitRows(call.returns))
      if (part.envelope) envelopes.add(part.rows);
  return { tests, sources, envelopes };
}

/**
 * The part of the blueprint to show: all of it, a top-level property, or the
 * fields at a path such as `policies[].resources`.
 */
function select(blueprint: Blueprint, section?: string, field?: string) {
  if (section !== undefined && field !== undefined)
    throw new Error("Give a section or --field, not both");
  if (field !== undefined) {
    const all = nestedFields(blueprint.fields);
    const found = all.filter(({ path }) => path === field);
    if (!found.length) {
      const name = field.split(".").at(-1);
      const similar = all
        .filter(({ path }) => path.split(".").at(-1) === name)
        .map(({ path }) => path);
      throw new Error(
        `Unknown field: ${field}. ` +
          (similar.length
            ? `Did you mean ${similar.join(", ")}?`
            : `Top-level fields: ${blueprint.fields.map((f) => f.name).join(", ")}`),
      );
    }
    const parent = field.includes(".")
      ? ` Conditions on the fields that contain it are not shown.`
      : "";
    return {
      value: { fields: found.map((f) => f.field) },
      scope: `Only the field ${field} and the fields inside it. The rest of the blueprint is not shown.${parent}`,
    };
  }
  if (section !== undefined) {
    if (!Object.hasOwn(blueprint, section))
      throw new Error(
        `Unknown section: ${section}. Sections: ${Object.keys(blueprint).join(", ")}`,
      );
    const others = Object.keys(blueprint).filter((key) => key !== section);
    return {
      value: { [section]: blueprint[section as keyof Blueprint] },
      scope: `Only ${section}. Not shown: ${others.join(", ")}.`,
    };
  }
  return { value: blueprint, scope: "The whole blueprint." };
}

/**
 * Renders a blueprint as compact text in which each test, source and plain
 * response envelope is an ID, followed by what each ID stands for. An ID stands
 * for the same thing in every selection from the same version of the file.
 */
export function showBlueprint(
  blueprint: Blueprint,
  { section, field }: { section?: string; field?: string } = {},
) {
  const { value, scope } = select(blueprint, section, field);
  const { tests, sources, envelopes } = references(blueprint);
  const used = new Set<string>();
  const ref = (id: string) => {
    used.add(id);
    return id;
  };
  let hidden = 0;

  function proof(value: JsonObject) {
    const parts = (value.tests ?? []).map((test: Test) =>
      ref(tests.add(citation(test))),
    );
    for (const [key, source] of sourcesOf(value))
      parts.push(`${key}=${ref(sources.add(source))}`);
    return `<${parts.join(" ")}>`;
  }

  function returns(rows: unknown[]) {
    return splitRows(rows).flatMap((part) => {
      if (!part.envelope) return part.rows.map((row) => () => render(row));
      hidden += part.rows.length;
      const id = ref(envelopes.add(part.rows));
      return [() => `<${id} ${part.rows.length} rows hidden>`];
    });
  }

  // Each child is rendered again on its own lines when the parent doesn't fit.
  function render(value: unknown, isReturns = false): string {
    if (value === null || typeof value !== "object")
      return JSON.stringify(value);
    const [open, close, children] = Array.isArray(value)
      ? [
          "[",
          "]",
          isReturns
            ? returns(value).map((child) => child())
            : value.map((item) => render(item)),
        ]
      : [
          "{",
          "}",
          Object.entries(value).map(([key, child]) => {
            const label = /^[A-Za-z_$][\w$]*$/.test(key)
              ? key
              : JSON.stringify(key);
            const text =
              key === "proof" && isProof(child)
                ? proof(child)
                : render(child, key === "returns" && Array.isArray(child));
            return `${label}:${text}`;
          }),
        ];
    const line = open + children.join(",") + close;
    if (line.length <= WIDTH && !line.includes("\n")) return line;
    return `${open}\n${children.join(",\n")}\n${close}`;
  }

  const body = render(value);
  const legend = <T>(entries: { id: string; value: T }[]) =>
    entries.filter(({ id }) => used.has(id));
  const shownTests = legend(tests.list());
  const shownSources = legend(sources.list());
  const shownEnvelopes = legend(envelopes.list());

  const lines = [
    `${blueprint.id} ${blueprint.version}`,
    scope,
    "Proofs use IDs such as <T1 provider=S1 thirdParty=S2>. The IDs are listed at the end.",
  ];
  if (hidden)
    lines.push(
      `${hidden} plain envelope rows are hidden in returns. <E1 N rows hidden> marks where, and E1 is listed at the end.`,
    );
  lines.push("", body);
  if (shownTests.length) {
    lines.push("", `Tests (${shownTests.length}), with verifiedAt`);
    for (const [path, group] of Map.groupBy(
      shownTests,
      ({ value }) => value.path,
    )) {
      lines.push(path);
      for (const { id, value } of group)
        lines.push(`${id} ${value.verifiedAt} ${JSON.stringify(value.name)}`);
    }
  }
  if (shownSources.length) {
    lines.push("", `Sources (${shownSources.length})`);
    for (const { id, value } of shownSources) lines.push(`${id} ${value}`);
  }
  if (shownEnvelopes.length) {
    lines.push("", `Envelopes (${shownEnvelopes.length})`);
    for (const { id, value } of shownEnvelopes)
      lines.push(`${id} ${JSON.stringify(value)}`);
  }
  return lines.join("\n");
}
