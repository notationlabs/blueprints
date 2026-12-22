import { expect, test } from "vitest";
import type { Blueprint } from "../../schema/index.d.ts";
import { readBlueprints } from "../../cli/lib/files/blueprints.ts";
import { showBlueprint } from "../../cli/lib/reports/show.ts";

/** Restores the JSON from the text alone, as a reader would with the lists. */
function restore(text: string) {
  const start = text.indexOf("\n\n") + 2;
  const end = text.indexOf("\n\n", start);
  const body = text.slice(start, end === -1 ? undefined : end);
  const known = new Map<string, unknown>();
  let path = "";
  for (const line of end === -1 ? [] : text.slice(end).split("\n")) {
    const [, id, rest] = /^([TSE]\d+) (.+)$/.exec(line) ?? [];
    if (!id || !rest) path = line;
    else if (id.startsWith("T"))
      known.set(id, {
        path,
        name: JSON.parse(rest.slice(11)),
        verifiedAt: rest.slice(0, 10),
      });
    else known.set(id, JSON.parse(rest));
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
      if (parts[0]!.startsWith("E")) {
        const rows = get(parts[0]!) as unknown[];
        expect(Number(parts[1])).toBe(rows.length);
        return rows.map((row) => JSON.stringify(row)).join(",");
      }
      const proof: Record<string, unknown> = {};
      const tests = parts.filter((part) => !part.includes("="));
      if (tests.length) proof.tests = tests.map(get);
      for (const part of parts.filter((part) => part.includes("="))) {
        const [name, id] = part.split("=");
        const citations = (proof[name!] ??= []) as unknown[];
        citations.push(get(id!));
      }
      return JSON.stringify(proof);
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
  evidence: { claims: { result: { statement: behaviour, proof } } },
});
const example = {
  id: "example/service/thing",
  version: "1.0.0",
  identity: { fields: ["id"], notes: [] },
  fields: [
    {
      name: "rules",
      type: "list<object>",
      notes: [note("older: <T9>", { tests: [day("2026-01-01")] })],
      fields: [
        {
          name: "kind",
          type: "string",
          notes: [
            note("newer", {
              provider: [
                { url: "https://example.org/a", location: "Reference" },
              ],
              thirdParty: [
                { url: "https://example.org/b", location: "Example" },
              ],
              tests: [day("2026-02-02")],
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
  expect(text).toContain("<T1>");
  expect(text).toContain("<T2 provider=S1 thirdParty=S2>");
  expect(text).toContain('T1 2026-01-01 "says \\"T1\\" <S1>"');
  expect(text).toContain("T2 2026-02-02");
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
  expect(section).toContain("Not shown: id, version, fields, calls.");
  expect(restore(section)).toEqual({ identity: example.identity });

  const field = showBlueprint(example, {
    field: "rules[].kind",
    details: true,
  });
  expect(restore(field)).toEqual({ fields: example.fields[0]!.fields });
  expect(field).toContain("Conditions on the fields that contain it");
  expect(field).toContain("T2 2026-02-02");
  expect(field).not.toContain("T1 2026-01-01");
});

test("unknown selections fail and list the choices", () => {
  expect(() => showBlueprint(example, { section: "field" })).toThrow(
    /Sections: id, version, identity, fields, calls/,
  );
  expect(() => showBlueprint(example, { field: "kind" })).toThrow(
    /Did you mean rules\[\]\.kind/,
  );
  expect(() =>
    showBlueprint(example, { section: "calls", field: "rules" }),
  ).toThrow(/not both/);
});

test("claim citations retain their role, location and basis in a field selection", () => {
  const bp = structuredClone(example);
  const url = "https://example.net/api";
  bp.fields[0]!.evidence = {
    claims: {
      accepted: {
        statement: "The API accepts a single rule.",
        proof: {
          tests: [day("2026-01-01")],
          provider: [
            { url, location: "rules" },
            { url, location: "Example", basis: "example" },
          ],
          thirdParty: [
            {
              url: "https://example.com",
              location: "create",
              basis: "implementation",
            },
          ],
        },
      },
      rejected: { statement: "The API requires at least two rules." },
    },
    conflicts: [
      {
        between: ["accepted", "rejected"],
        reason: "A single rule was accepted.",
      },
    ],
  };
  const text = showBlueprint(bp, { field: "rules", details: true });
  expect(restore(text)).toEqual({ fields: bp.fields });
  expect(text).toContain("provider=S3 provider=S4 thirdParty=S5");
});

test("the default view keeps group IDs across selections and expands weak and disputed claims", () => {
  const bp = structuredClone(example);
  const source = { url: "https://example.org", location: "Reference" };
  const specification = { ...source, basis: "specification" as const };
  bp.fields[0]!.fields![0]!.evidence = {
    claims: {
      documented: {
        statement: "Documented.",
        proof: { provider: [specification] },
      },
      observed: {
        statement: "Observed.",
        proof: { tests: [day("2026-02-04")] },
      },
      confirmed: {
        statement: "Confirmed.",
        proof: { provider: [specification], tests: [day("2026-02-04")] },
      },
      other: {
        statement: "Third party only.",
        proof: { thirdParty: [specification] },
      },
      unknown: { statement: "Basis missing.", proof: { provider: [source] } },
      sample: {
        statement: "Sample only.",
        proof: { provider: [{ ...source, basis: "example" }] },
      },
      implementation: {
        statement: "Implementation only.",
        proof: { provider: [{ ...source, basis: "implementation" }] },
      },
      unsupported: { statement: "No citation." },
      allowed: { statement: "Allowed.", proof: { provider: [specification] } },
      refused: { statement: "Refused.", proof: { tests: [day("2026-02-04")] } },
    },
    conflicts: [
      { between: ["allowed", "refused"], reason: "Observed refusal." },
    ],
  };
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
  expect(restore(details)).toEqual(bp.fields[0]!.fields![0]!.evidence);
  expect(details).toContain("T3 2026-02-04");
  expect(details).not.toContain("T1 2026-01-01");
});

test("unknown claim groups and mixed selections fail", () => {
  expect(() => showBlueprint(example, { section: "@9" })).toThrow(
    /Unknown claim group @9/,
  );
  expect(() =>
    showBlueprint(example, { section: "@1", field: "rules" }),
  ).toThrow(/not both/);
});
