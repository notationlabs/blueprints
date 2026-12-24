import type { Blueprint, Claim } from "../../../schema/index.d.ts";
import type { JsonObject } from "../../utils/json.ts";
import {
  claimGroups,
  sourceIndex,
  type ClaimGroup,
} from "../queries/citations.ts";
import { nestedFields } from "../queries/fields.ts";

const WIDTH = 160;
const ENVELOPE = /^(success|errors|messages)(\[\]\.(code|message))?$/;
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

function references(blueprint: Blueprint) {
  const groups = new Map<ClaimGroup, { id: string; pointer: string }>();
  for (const { subject, pointer } of claimGroups(blueprint))
    groups.set(subject, {
      id: "@" + (groups.size + 1),
      pointer: pointer || blueprint.id,
    });
  const envelopes = ids<unknown[]>("E");
  for (const call of blueprint.calls)
    for (const part of splitRows(call.returns))
      if (part.envelope) envelopes.add(part.rows);
  return { sources: sourceIndex(blueprint), envelopes, groups };
}

type Selection = {
  /** A top-level property, or a claim group such as `@1`. */
  section?: string;
  /** The path of a field, such as `policies[].resources`. */
  field?: string;
  call?: string;
  /** An error code. Several errors can have the same code. */
  error?: string;
  operation?: string;
};

function pick<T>(
  kind: string,
  items: readonly T[],
  nameOf: (item: T) => string | undefined,
  name: string,
) {
  const found = items.filter((item) => nameOf(item) === name);
  if (found.length) return found;
  const names = new Set(items.map(nameOf).filter(Boolean));
  throw new Error(
    `Unknown ${kind}: ${name}. ` +
      (names.size
        ? `Choose from: ${[...names].join(", ")}`
        : "There are none."),
  );
}

function select(
  blueprint: Blueprint,
  { section, field, call, error, operation }: Selection,
) {
  if (call !== undefined)
    return {
      value: { calls: pick("call", blueprint.calls, (c) => c.name, call) },
      scope: `Only the call ${call}. Its errors are in the errors section.`,
    };
  if (error !== undefined)
    return {
      value: {
        errors: pick("error", blueprint.errors ?? [], (e) => e.code, error),
      },
      scope: `Only the errors with the code ${error}.`,
    };
  if (operation !== undefined)
    return {
      value: {
        operations: pick(
          "operation",
          blueprint.operations,
          (o) => o.name,
          operation,
        ),
      },
      scope: `Only the operation ${operation}.`,
    };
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

type Sources = ReturnType<typeof sourceIndex>;

function support(claim: Claim, sources: Sources) {
  const kinds = new Set<string>();
  for (const id of claim.provider ?? [])
    kinds.add(sources.get(id)?.basis ?? "unspecified");
  for (const id of claim.thirdParty ?? [])
    kinds.add("third-party " + (sources.get(id)?.basis ?? "unspecified"));
  if (claim.tests?.length) kinds.add("tested");
  return {
    label: [...kinds].join("+") || "unproved",
    expand: !kinds.has("specification") && !kinds.has("tested"),
  };
}

function summarize(
  { claims, conflicts }: ClaimGroup,
  id: string,
  sources: Sources,
) {
  const disputed = new Set(conflicts?.flatMap((pair) => pair.between));
  const labels = new Map<string, string[]>();
  const statements: [string, string][] = [];
  for (const [name, claim] of Object.entries(claims)) {
    const { label, expand } = support(claim, sources);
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
  { details, ...selected }: Selection & { details?: boolean } = {},
) {
  const { section } = selected;
  if (Object.values(selected).filter((name) => name !== undefined).length > 1)
    throw new Error(
      "Give only one of a section, --field, --call, --error or --operation",
    );
  const { sources, envelopes, groups } = references(blueprint);
  const title = `${blueprint.id} ${blueprint.version}`;
  const usage = `Run pok show ${blueprint.id} @ID for statements and citation IDs. Add --details to any selection for all statements and citations.`;
  const used = new Set<string>();
  const ref = (id: string) => {
    used.add(id);
    return id;
  };
  let selection;
  if (section?.startsWith("@")) {
    const group = [...groups].find(([, { id }]) => id === section);
    if (!group)
      throw new Error(
        `Unknown claim group ${section}. Run pok show ${blueprint.id} --full to find group IDs.`,
      );
    const [evidence, { pointer }] = group;
    const { claims, conflicts } = evidence;
    selection = {
      value: { claims, ...(conflicts && { conflicts }) },
      scope: `${section} ${pointer}`,
    };
    if (!details) {
      const lines = [
        title,
        selection.scope,
        `Run pok show ${blueprint.id} ${section} --details for the cited sources and tests.`,
        "",
      ];
      for (const [name, claim] of Object.entries(evidence.claims))
        lines.push(
          `${name} [${support(claim, sources).label}] ${claim.statement}` +
            proof(claim),
        );
      for (const conflict of evidence.conflicts ?? [])
        lines.push(conflict.between.join(" vs ") + " — " + conflict.reason);
      return lines.join("\n");
    }
  } else selection = select(blueprint, selected);
  const { value, scope } = selection;
  let hidden = 0;

  function proof(claim: Claim) {
    const parts = [...(claim.tests ?? [])];
    for (const key of ["provider", "thirdParty"] as const)
      for (const id of claim[key] ?? []) parts.push(key + "=" + id);
    return parts.length ? " <" + parts.join(" ") + ">" : "";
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
      const group = groups.get(value as ClaimGroup);
      if (group) {
        const { claims, conflicts, ...rest } = value as ClaimGroup;
        return render({
          ...rest,
          ...summarize({ claims, conflicts }, group.id, sources),
        });
      }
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
            const text = render(
              child,
              key === "returns" && Array.isArray(child),
            );
            return `${label}:${text}`;
          }),
        ];
    const line = open + children.join(",") + close;
    if (line.length <= WIDTH && !line.includes("\n")) return line;
    return `${open}\n${children.join(",\n")}\n${close}`;
  }

  function subject() {
    if (section === "sources" || section === "tests") return value;
    if (details && value === blueprint) return blueprint;
    const { tests: _, sources: __, ...rest } = value as JsonObject;
    if (!details) {
      const group = groups.get(blueprint as ClaimGroup);
      if (group && value === blueprint) {
        const { claims, conflicts, ...others } = rest;
        return {
          ...others,
          ...summarize(blueprint as ClaimGroup, group.id, sources),
        };
      }
      return rest;
    }
    const used = new Set<string>();
    for (const { subject: group } of claimGroups(rest)) {
      for (const claim of Object.values(group.claims))
        for (const key of ["provider", "thirdParty", "tests"] as const)
          for (const id of claim[key] ?? []) used.add(id);
    }
    const keep = <T>(entries: Record<string, T>) =>
      Object.fromEntries(
        Object.entries(entries).filter(([id]) => used.has(id)),
      );
    const tests = keep(blueprint.tests ?? {});
    const selectedSources = blueprint.sources
      ?.map((s) => ({ ...s, locations: keep(s.locations) }))
      .filter((s) => Object.keys(s.locations).length);
    return {
      ...rest,
      ...(Object.keys(tests).length && { tests }),
      ...(selectedSources?.length && { sources: selectedSources }),
    };
  }
  const body = render(subject());
  const shownEnvelopes = envelopes.list().filter(({ id }) => used.has(id));

  const lines = [
    title,
    scope,
    ...(details || !groups.size
      ? []
      : [
          usage,
          "Disputed statements and those without a provider specification or test appear inline. A test alone does not establish a provider guarantee.",
        ]),
  ];
  if (hidden)
    lines.push(
      `${hidden} plain envelope rows are hidden in returns. <E1 N rows hidden> marks where, and E1 is listed at the end.`,
    );
  lines.push("", body);
  if (shownEnvelopes.length) {
    lines.push("", `Envelopes (${shownEnvelopes.length})`);
    for (const { id, value } of shownEnvelopes)
      lines.push(`${id} ${JSON.stringify(value)}`);
  }
  return lines.join("\n");
}
