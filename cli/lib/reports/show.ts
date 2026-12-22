import type {
  Blueprint,
  Citation,
  Claim,
  Evidence,
  Test,
} from "../../../schema/index.d.ts";
import { walkObjects, type JsonObject } from "../../utils/json.ts";
import { nestedFields } from "../queries/fields.ts";

const WIDTH = 160;
const ENVELOPE = /^(success|errors|messages)(\[\]\.(code|message))?$/;
const CITATIONS = ["provider", "thirdParty"];
const PROOF_KEYS = [...CITATIONS, "tests"];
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
  for (const key of CITATIONS)
    for (const { url, location, basis } of (proof[key] ?? []) as Citation[])
      yield [key, JSON.stringify({ url, location, basis })] as const;
}

function references(blueprint: Blueprint) {
  const tests = ids<Test>("T");
  const sources = ids<string>("S");
  const envelopes = ids<unknown[]>("E");
  const groups = new Map<Evidence, { id: string; pointer: string }>();
  walkObjects(blueprint, (object, pointer) => {
    if (object.evidence?.claims)
      groups.set(object.evidence, {
        id: "@" + (groups.size + 1),
        pointer: pointer || blueprint.id,
      });
    if (isProof(object.proof)) {
      for (const [, source] of sourcesOf(object.proof)) sources.add(source);
      for (const test of object.proof.tests ?? []) tests.add(citation(test));
    }
  });
  for (const call of blueprint.calls)
    for (const part of splitRows(call.returns))
      if (part.envelope) envelopes.add(part.rows);
  return { tests, sources, envelopes, groups };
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

function support({ proof }: Claim) {
  const kinds = new Set<string>();
  for (const source of proof?.provider ?? [])
    kinds.add(source.basis ?? "unspecified");
  for (const source of proof?.thirdParty ?? [])
    kinds.add("third-party " + (source.basis ?? "unspecified"));
  if (proof?.tests?.length) kinds.add("tested");
  return {
    label: [...kinds].join("+") || "unproved",
    expand: !kinds.has("specification") && !kinds.has("tested"),
  };
}

function summarize({ claims, conflicts }: Evidence, id: string) {
  const disputed = new Set(conflicts?.flatMap((pair) => pair.between));
  const labels = new Map<string, string[]>();
  const statements: [string, string][] = [];
  for (const [name, claim] of Object.entries(claims)) {
    const { label, expand } = support(claim);
    if (expand || disputed.has(name))
      statements.push([name, `[${label}] ${claim.statement}`]);
    else {
      const names = labels.get(label) ?? [];
      names.push(name);
      labels.set(label, names);
    }
  }
  const hints = [...labels].map(
    ([label, names]) => label + "(" + names.join(",") + ")",
  );
  return {
    claims: [id, ...hints].join(" "),
    ...(statements.length && { statements: Object.fromEntries(statements) }),
    ...(conflicts && { conflicts }),
  };
}

/** Keeps IDs stable across selections from the same file. */
export function showBlueprint(
  blueprint: Blueprint,
  {
    section,
    field,
    details,
  }: { section?: string; field?: string; details?: boolean } = {},
) {
  const { tests, sources, envelopes, groups } = references(blueprint);
  const title = `${blueprint.id} ${blueprint.version}`;
  const usage = `Run pok show ${blueprint.id} @ID for statements and citation IDs. Add --details to any selection for all statements and citations.`;
  const used = new Set<string>();
  const ref = (id: string) => {
    used.add(id);
    return id;
  };
  let selection;
  if (section?.startsWith("@")) {
    if (field !== undefined)
      throw new Error("Give a claim group or --field, not both");
    const group = [...groups].find(([, { id }]) => id === section);
    if (!group)
      throw new Error(
        `Unknown claim group ${section}. Run pok show ${blueprint.id} to find group IDs.`,
      );
    const [evidence, { pointer }] = group;
    selection = { value: evidence, scope: `${section} ${pointer}` };
    if (!details) {
      const lines = [
        title,
        selection.scope,
        `Run pok show ${blueprint.id} ${section} --details for the cited sources and tests.`,
        "",
      ];
      for (const [name, claim] of Object.entries(evidence.claims))
        lines.push(
          `${name} [${support(claim).label}] ${claim.statement}` +
            (claim.proof ? " " + proof(claim.proof) : ""),
        );
      for (const conflict of evidence.conflicts ?? [])
        lines.push(conflict.between.join(" vs ") + " — " + conflict.reason);
      return lines.join("\n");
    }
  } else selection = select(blueprint, section, field);
  const { value, scope } = selection;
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

  function render(value: unknown, isReturns = false): string {
    if (value === null || typeof value !== "object")
      return JSON.stringify(value);
    if (!details) {
      const group = groups.get(value as Evidence);
      if (group) return render(summarize(value as Evidence, group.id));
    }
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
    title,
    scope,
    ...(details || !groups.size
      ? []
      : [
          usage,
          "Disputed statements and those without a provider specification or test appear inline. A test alone does not establish a provider guarantee.",
        ]),
    ...(shownTests.length || shownSources.length
      ? [
          "Proofs use IDs such as <T1 provider=S1 thirdParty=S2>. The IDs are listed at the end.",
        ]
      : []),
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
