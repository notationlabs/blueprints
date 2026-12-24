import { expect, test } from "vitest";
import type { Blueprint } from "../../schema/index.d.ts";
import { readBlueprints } from "../../cli/lib/files/blueprints.ts";
import { outlineBlueprint } from "../../cli/lib/reports/outline.ts";
import { showBlueprint } from "../../cli/lib/reports/show.ts";

/** Restores the JSON from the text alone, as a reader would with the lists. */
function restore(text: string) {
  const start = text.indexOf("\n\n") + 2;
  const end = text.indexOf("\n\n", start);
  const body = text.slice(start, end === -1 ? undefined : end);
  const known = new Map<string, unknown>();
  for (const line of end === -1 ? [] : text.slice(end).split("\n")) {
    const [, id, rest] = /^(E\d+) (.+)$/.exec(line) ?? [];
    if (id && rest) known.set(id, JSON.parse(rest));
  }
  const get = (id: string) => {
    if (!known.has(id)) throw new Error("Unlisted ID: " + id);
    return known.get(id);
  };
  const json = body.replace(
    /"(?:[^"\\]|\\.)*"|<([^>]+)>|([A-Za-z_$][\w$]*)(?=:)/g,
    (match, marker?: string, key?: string) => {
      if (key) return JSON.stringify(key);
      if (!marker) return match;
      const parts = marker.split(" ");
      const rows = get(parts[0]!) as unknown[];
      expect(Number(parts[1])).toBe(rows.length);
      return rows.map((row) => JSON.stringify(row)).join(",");
    },
  );
  return JSON.parse(json);
}

const day = (verifiedAt: string) => ({
  path: "tests/a.test.ts",
  name: 'says "T1" <S1>',
  verifiedAt,
});
const note = (behaviour: string, proof: object) => ({
  behaviour,
  status: "verified",
  claims: { result: { statement: behaviour, ...proof } },
});
const example = {
  id: "example/service/thing",
  version: "1.0.0",
  tests: { T1: day("2026-01-01"), T2: day("2026-02-02") },
  sources: [
    { url: "https://example.org/a", locations: { S1: "Reference" } },
    { url: "https://example.org/b", locations: { S2: "Example" } },
  ],
  identity: { fields: ["id"], notes: [] },
  fields: [
    {
      name: "rules",
      type: "list<object>",
      notes: [note("older: <T9>", { tests: ["T1"] })],
      fields: [
        {
          name: "kind",
          type: "string",
          notes: [
            note("newer", {
              provider: ["S1"],
              thirdParty: ["S2"],
              tests: ["T2"],
            }),
            { behaviour: "untested", status: "unverified", testBlockedBy: "x" },
          ],
        },
      ],
    },
  ],
  calls: [
    {
      name: "GET /thing",
      returns: [
        { path: "success", type: "boolean" },
        { path: "errors", type: "list<object>" },
        { path: "errors[].code", type: "integer", text: "Always 7." },
        { path: "result.id", field: "id" },
      ],
    },
  ],
} as unknown as Blueprint;

test("the text restores every blueprint in the repository", () => {
  const files = readBlueprints();
  expect(files.length).toBeGreaterThan(0);
  for (const { filePath, blueprint } of files)
    expect(
      restore(showBlueprint(blueprint, { details: true })),
      filePath,
    ).toEqual(blueprint);
});

test("citations with different dates stay apart, and sources keep their role", () => {
  const text = showBlueprint(example, { details: true });
  expect(restore(text)).toEqual(example);
  expect(text).toContain('provider:["S1"],thirdParty:["S2"],tests:["T2"]');
  expect(text).toContain('verifiedAt:"2026-01-01"');
  expect(text).toContain('verifiedAt:"2026-02-02"');
});

test("only plain envelope rows are hidden, and the text counts and lists them", () => {
  const text = showBlueprint(example, { section: "calls" });
  expect(text).toContain("2 plain envelope rows are hidden");
  expect(text).toContain("<E1 2 rows hidden>");
  expect(text).toContain('text:"Always 7."');
  expect(text).toContain('E1 [{"path":"success"');
});

test("a selection says what it leaves out and keeps the IDs of the whole", () => {
  const section = showBlueprint(example, {
    section: "identity",
    details: true,
  });
  expect(section).toContain(
    "Not shown: id, version, tests, sources, fields, calls.",
  );
  expect(restore(section)).toEqual({ identity: example.identity });

  const field = showBlueprint(example, {
    field: "rules[].kind",
    details: true,
  });
  expect(restore(field)).toEqual({
    fields: example.fields[0]!.fields,
    tests: { T2: example.tests!.T2 },
    sources: example.sources,
  });
  expect(field).toContain("Conditions on the fields that contain it");
  expect(field).toContain("2026-02-02");
  expect(field).not.toContain("2026-01-01");
});

test("unknown selections fail and list the choices", () => {
  expect(() => showBlueprint(example, { section: "field" })).toThrow(
    /Sections: id, version, tests, sources, identity, fields, calls/,
  );
  expect(() => showBlueprint(example, { field: "kind" })).toThrow(
    /Did you mean rules\[\]\.kind/,
  );
  expect(() =>
    showBlueprint(example, { section: "calls", field: "rules" }),
  ).toThrow(/only one of/);
});

test("claim citations retain their role, location and basis in a field selection", () => {
  const bp = structuredClone(example);
  const url = "https://example.net/api";
  bp.sources!.push({
    url,
    basis: "example",
    locations: { S3: "Example", S4: "Unused" },
  });
  bp.fields[0]!.claims = {
    accepted: { statement: "The API accepts a single rule.", provider: ["S3"] },
  };
  const text = showBlueprint(bp, { field: "rules", details: true });
  expect(restore(text)).toEqual({
    fields: bp.fields,
    tests: bp.tests,
    sources: [
      ...example.sources!,
      { url, basis: "example", locations: { S3: "Example" } },
    ],
  });
});

test("the default view keeps group IDs across selections and expands weak and disputed claims", () => {
  const bp = structuredClone(example);
  bp.tests!.T3 = day("2026-02-04");
  bp.sources!.push(
    {
      url: "https://example.org",
      locations: { S3: "Reference" },
      basis: "specification",
    },
    {
      url: "https://example.org",
      locations: { S4: "Example" },
      basis: "example",
    },
    {
      url: "https://example.org",
      locations: { S5: "Code" },
      basis: "implementation",
    },
  );
  const groupData = {
    claims: {
      documented: {
        statement: "Documented.",
        provider: ["S3"],
      },
      observed: {
        statement: "Observed.",
        tests: ["T3"],
      },
      confirmed: {
        statement: "Confirmed.",
        provider: ["S3"],
        tests: ["T3"],
      },
      other: {
        statement: "Third party only.",
        thirdParty: ["S3"],
      },
      unknown: { statement: "Basis missing.", provider: ["S1"] },
      sample: {
        statement: "Sample only.",
        provider: ["S4"],
      },
      implementation: {
        statement: "Implementation only.",
        provider: ["S5"],
      },
      unsupported: { statement: "No citation." },
      allowed: { statement: "Allowed.", provider: ["S3"] },
      refused: { statement: "Refused.", tests: ["T3"] },
    },
    conflicts: [
      { between: ["allowed", "refused"], reason: "Observed refusal." },
    ],
  };
  Object.assign(bp.fields[0]!.fields![0]!, groupData);
  for (const selection of [
    {},
    { section: "fields" },
    { field: "rules[].kind" },
  ]) {
    const view = showBlueprint(bp, selection);
    expect(view).toContain("pok show example/service/thing @ID");
    expect(view).toContain("--details");
    expect(view).toContain(
      "@2 specification(documented) tested(observed) specification+tested(confirmed)",
    );
    expect(view).not.toMatch(
      /Documented\.|Observed\.|Confirmed\.|https:|verifiedAt/,
    );
    for (const phrase of [
      "[third-party specification] Third party only.",
      "[unspecified] Basis missing.",
      "[example] Sample only.",
      "[implementation] Implementation only.",
      "[unproved] No citation.",
      "[specification] Allowed.",
      "[tested] Refused.",
      'between:["allowed","refused"]',
      "Observed refusal.",
    ])
      expect(view).toContain(phrase);
  }
  const group = showBlueprint(bp, { section: "@2" });
  expect(group).toContain("@2 fields[0].fields[0]");
  expect(group).toContain("pok show example/service/thing @2 --details");
  expect(group).toContain(
    "confirmed [specification+tested] Confirmed. <T3 provider=S3>",
  );
  expect(group).toContain("allowed vs refused — Observed refusal.");
  expect(group).not.toContain("https:");
  const details = showBlueprint(bp, { section: "@2", details: true });
  expect(restore(details)).toEqual({
    ...groupData,
    tests: { T3: bp.tests!.T3 },
    sources: bp.sources!.filter((_, i) => i !== 1),
  });
});

test("unknown claim groups and mixed selections fail", () => {
  expect(() => showBlueprint(example, { section: "@9" })).toThrow(
    /Unknown claim group @9/,
  );
  expect(() =>
    showBlueprint(example, { section: "@1", field: "rules" }),
  ).toThrow(/only one of/);
});

const outlined = {
  id: "example/service/thing",
  version: "1.0.0",
  summary: "A thing.",
  identity: { fields: ["id"], notes: [note("reused", {})] },
  fields: [
    {
      name: "rules",
      type: "list<object>",
      role: "input",
      requiredBy: [{ call: "PutThing" }],
      createOnly: true,
      notes: [],
      rejectedInputs: [{ valueOrPattern: "empty" }],
      fields: [
        {
          name: "kind",
          type: "string",
          role: "input",
          notes: [
            { ...note("odd", {}), conflicts: [{ between: ["a", "b"] }] },
            note("late", {}),
          ],
        },
      ],
    },
  ],
  calls: [
    { name: "PutThing", returns: [], notes: [note("slow", {})] },
    { name: "GetThing", returns: [], notes: [] },
  ],
  operations: [
    {
      name: "update",
      steps: [
        {
          oneOfCalls: ["PutThing"],
          poll: { call: "GetThing", field: "State" },
        },
        { oneOfCalls: ["PutThing", "GetThing"], when: "tags change" },
      ],
      notes: [],
    },
  ],
  errors: [
    { code: "Busy", kind: "retry", notes: [note("first", {})] },
    { code: "Busy", kind: "refused", notes: [note("second", {})] },
    { kind: "unknown" },
  ],
  limits: [{ measure: "things", max: "5" }],
} as unknown as Blueprint;

test("the outline lists every part and marks the item that has the warning", () => {
  const lines = outlineBlueprint(outlined).split("\n");
  expect(lines.slice(lines.indexOf("Fields"))).toEqual([
    "Fields",
    "rules list<object> input required createOnly x1",
    "  kind string input !2 ?1",
    "",
    "Calls",
    "PutThing !1",
    "GetThing",
    "",
    "Operations",
    "update: PutThing then wait for State; PutThing or GetThing (conditional)",
    "",
    "Errors",
    "Busy !2, (no code)",
    "",
    "Other sections",
    "identity !1, limits(1)",
  ]);
});

test("every item in the outline of every blueprint can be opened", () => {
  for (const { filePath, blueprint } of readBlueprints()) {
    const text = outlineBlueprint(blueprint);
    const options = [
      ...blueprint.calls.map(({ name }) => ({ call: name })),
      ...blueprint.operations.map(({ name }) => ({ operation: name })),
      ...(blueprint.errors ?? []).flatMap(({ code }) =>
        code ? [{ error: code }] : [],
      ),
    ];
    for (const option of options) {
      const [name] = Object.values(option);
      expect(text, filePath).toContain(name);
    }
    for (const option of [options[0]!, options.at(-1)!])
      expect(showBlueprint(blueprint, option), filePath).toContain("Only the");
  }
});

test("a call, an error or an operation can be opened alone", () => {
  const call = restore(showBlueprint(outlined, { call: "PutThing" }));
  expect(call.calls.map((c: { name: string }) => c.name)).toEqual(["PutThing"]);
  const error = restore(showBlueprint(outlined, { error: "Busy" }));
  expect(error.errors).toHaveLength(2);
  const operation = restore(showBlueprint(outlined, { operation: "update" }));
  expect(operation.operations).toHaveLength(1);

  expect(() => showBlueprint(outlined, { call: "Put" })).toThrow(
    "Unknown call: Put. Choose from: PutThing, GetThing",
  );
  expect(() =>
    showBlueprint(outlined, { call: "PutThing", error: "Busy" }),
  ).toThrow(/only one of/);
});
