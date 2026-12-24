import { expect, test } from "vitest";
import type { ClaimGroup as Evidence } from "../../cli/lib/queries/citations.ts";
import { schemaErrors } from "../../cli/lib/checks/schema.ts";
import { citationsExist } from "../../cli/lib/checks/proofs.ts";
import { toSubject } from "../../cli/lib/checks/subject.ts";
import { listCitations } from "../../cli/lib/queries/citations.ts";
import { evidenceSummary, reconcile } from "../../cli/lib/reports/evidence.ts";
import { blueprint, field, file } from "./fixtures.ts";

const source = {
  url: "https://example.org/api",
  locations: { S1: "weight", S2: "Single route" },
};
const observed = {
  path: "tests/generator/claims.test.ts",
  name: "a single test can support several claims",
  verifiedAt: "2026-12-17",
};
const evidence: Evidence = {
  claims: {
    required: {
      statement: "Every route requires a weight.",
      provider: ["S1"],
    },
    single: {
      statement: "A single route with weight 100 is valid.",
      provider: ["S1", "S2"],
      thirdParty: ["S3"],
      tests: ["T1"],
    },
    omitted: {
      statement:
        "Creation succeeded when the first route had weight 100 and the second had no weight.",
      tests: ["T1"],
    },
    reversed: {
      statement:
        "Creation succeeds when only the second route has a weight of 100.",
    },
  },
  conflicts: [
    {
      between: ["required", "omitted"],
      reason: "Creation succeeded without the second weight.",
    },
  ],
};

const alias = (facts: Evidence) =>
  blueprint("aws/fixture/alias", {
    fields: [field("weight", facts)],
    tests: { T1: observed },
    sources: [
      source,
      {
        url: "https://example.net",
        basis: "example",
        locations: { S3: "Usage" },
      },
    ],
  });

const errors = (facts: unknown) => schemaErrors(alias(facts as Evidence));

test("a single test can support several claims", () => {
  const bp = alias(evidence);
  expect(schemaErrors(bp)).toEqual([]);
  const subject = toSubject(file(bp));
  expect(citationsExist(subject, [subject])).toEqual([]);
  expect(listCitations(bp).map((c) => c.pointer)).toEqual([
    "fields[0].claims.single",
    "fields[0].claims.omitted",
  ]);
  expect(evidenceSummary(bp)).toMatchObject({
    tests: 1,
    sourceOnly: 1,
    unprovedClaims: 1,
    conflicts: 1,
  });
  expect(reconcile([bp], [observed], [], () => true)).toMatchObject({
    matched: 1,
    missing: [],
    uncited: [],
  });
});

test("claims about a requirement and its error stay with the call when calls move", () => {
  const id = field("id", {
    requiredBy: [
      {
        call: "Update",
        claims: { required: { statement: "The caller must supply an ID." } },
        error: {
          kind: "refused",
          claims: {
            missingId: {
              statement: "Omitting the ID produced a refusal.",
              tests: ["T1"],
            },
          },
        },
      },
      { call: "Delete" },
    ],
  });
  const bp = blueprint("aws/fixture/item", {
    fields: [id],
    tests: { T1: observed },
  });
  expect(schemaErrors(bp)).toEqual([]);
  id.requiredBy!.reverse();
  expect(schemaErrors(bp)).toEqual([]);
  expect(listCitations(bp)[0]?.pointer).toBe(
    "fields[0].requiredBy[1].error.claims.missingId",
  );
});

test("a conflict names distinct local claims regardless of claim order", () => {
  const claims = Object.fromEntries(Object.entries(evidence.claims).reverse());
  expect(errors({ ...evidence, claims })).toEqual([]);
  const conflict = (a: string, b: string) => ({
    between: [a, b],
    reason: "An exception.",
  });
  for (const key of ["missing", "toString", "constructor"]) {
    const bp = alias({
      claims: { [key]: { statement: "A different subject." } },
    });
    Object.assign(bp, {
      claims,
      conflicts: [{ between: ["single", key], reason: "An exception." }],
    });
    expect(schemaErrors(bp)).toEqual([
      `conflicts[0].between[1]: Unknown claim: ${key}`,
    ]);
  }
  expect(errors({ claims, conflicts: [conflict("single", "single")] })).toEqual(
    [expect.stringContaining("itself")],
  );
  const pair = conflict("single", "omitted");
  for (const duplicate of [pair, conflict("omitted", "single")])
    expect(errors({ claims, conflicts: [pair, duplicate] })).toEqual([
      expect.stringContaining("already has a conflict"),
    ]);
});

test("claims may lack proof, but evidence, citations and conflicts cannot be empty", () => {
  const statement = "A single route is valid.";
  const claims = { single: { statement } };
  expect(errors({ claims })).toEqual([]);
  for (const invalid of [
    { claims: {} },
    { claims: { "bad.key": { statement } } },
    { claims: { ...claims, ["__proto__"]: { statement } } },
    { claims: { a: { statement: " " } } },
    { claims, conflicts: [] },
    { claims, conflicts: [{ between: ["single"], reason: "Incomplete." }] },
    {
      ...evidence,
      conflicts: [
        { between: ["single", "omitted", "required"], reason: "Too many." },
      ],
    },
    {
      ...evidence,
      conflicts: [{ between: ["single", "omitted"], reason: " " }],
    },
  ])
    expect(errors(invalid), JSON.stringify(invalid)).not.toEqual([]);
  for (const invalid of [
    { proof: { tests: ["T1"] } },
    { source: source.url },
    { tests: [] },
    { provider: [] },
    { thirdParty: [] },
    { provider: [source] },
    { tests: [observed] },
    { provider: ["T1"] },
    { thirdParty: ["S99"] },
    { tests: ["T99"] },
  ])
    expect(
      errors({ claims: { single: { statement, ...invalid } } }),
      JSON.stringify(invalid),
    ).not.toEqual([]);
});

test("source and test IDs must resolve in this blueprint", () => {
  const bp = alias(evidence);
  for (const invalid of [
    { sources: [] },
    { tests: {} },
    { sources: [source, source] },
    { sources: [{ ...source, locations: {} }] },
    { sources: [{ ...source, locations: { S1: " " } }] },
    { sources: [{ ...source, url: "http://example.org" }] },
    { sources: [{ ...source, basis: "guess" }] },
    { tests: { T1: { ...observed, path: "wrong" } } },
    { evidence },
  ])
    expect(
      schemaErrors({ ...bp, ...invalid }),
      JSON.stringify(invalid),
    ).not.toEqual([]);
});

test("the old inline proof format is rejected", () => {
  const bp = alias(evidence);
  for (const proof of [
    { tests: [observed] },
    { source: source.url },
    { provider: [source] },
  ]) {
    Object.assign(bp.fields[0]!, { requiredBy: [{ call: "Create", proof }] });
    expect(schemaErrors(bp)).toEqual([expect.stringContaining("proof")]);
  }
});

test("an unsupported hypothesis cannot establish a property that requires evidence", () => {
  const bp = blueprint("aws/fixture/item", {
    fields: [
      field("id", {
        neverReturned: {
          claims: { absent: { statement: "The ID is never returned." } },
        },
      }),
    ],
  });
  expect(schemaErrors(bp)).toEqual([expect.stringContaining("must cite")]);
  bp.fields[0]!.neverReturned!.claims.reads = {
    statement: "All calls omitted the ID.",
    provider: ["S1"],
  };
  expect(schemaErrors(bp)).toEqual([]);
});

test("a tested rejection still requires the provider's error message", () => {
  const bp = blueprint("aws/fixture/item", {
    tests: { T1: observed },
    fields: [
      field("id", {
        rejectedInputs: [
          {
            valueOrPattern: "",
            error: { kind: "invalid input" },
            claims: {
              empty: {
                statement: "An empty ID was rejected.",
                tests: ["T1"],
              },
            },
          },
        ],
      }),
    ],
  });
  expect(schemaErrors(bp)).toEqual([expect.stringContaining("error.message")]);
  bp.fields[0]!.rejectedInputs![0].error.message = "Invalid ID";
  expect(schemaErrors(bp)).toEqual([]);
});
