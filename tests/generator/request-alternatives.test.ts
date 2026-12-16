import { expect, test } from "vitest";
import type { Call } from "../../schema/index.d.ts";
import { callProblems } from "../../cli/lib/queries/calls.ts";
import {
  requestOf,
  sdkRequestOf,
  valueTypes,
} from "../../cli/lib/writers/client-types.ts";
import { blueprint, call, field } from "./fixtures.ts";

const resource = blueprint("cloudflare/fixture/thing", {
  fields: [
    field("id"),
    field("scope", { requiredBy: [{ call: "POST /query" }] }),
  ],
});
const values = valueTypes(resource);
const query = call("POST /query", {
  sends: [
    { path: "scope", field: "scope" },
    { path: "vector", type: "list<number>" },
    { path: "vectorId", field: "id" },
    { path: "count", type: "integer" },
  ],
  requiresAtLeastOneOf: ["vector", "vectorId"],
});

test("each alternative is required in one branch while the other inputs keep their requirements", () => {
  expect(requestOf(resource, query, values).type).toBe(
    "{ scope: string; vector: Array<number>; vectorId?: string; count?: number; } | { scope: string; vector?: Array<number>; vectorId: string; count?: number; }",
  );
  const sdk = call("Query", {
    sends: query.sends.slice(1, 3),
    requiresAtLeastOneOf: query.requiresAtLeastOneOf,
  });
  expect(sdkRequestOf(resource, sdk, values)).toBe(
    "{ vector: Array<number>; vectorId?: string; } | { vector?: Array<number>; vectorId: string; }",
  );
});

test("the checker and generator reject missing, repeated, nested, fixed and mandatory alternatives", () => {
  const sends: Call["sends"] = [
    ...query.sends,
    { path: "options", type: "object" },
    { path: "options.mode", type: "string" },
    { path: "type", type: "string", const: "test" },
    { path: "limit", type: "integer", required: true },
    { path: "parent", type: "string", in: "path" },
  ];
  for (const name of [
    "absent",
    "vector",
    "options.mode",
    "type",
    "scope",
    "limit",
    "parent",
  ]) {
    const invalid = { ...query, sends, requiresAtLeastOneOf: ["vector", name] };
    expect(callProblems(resource, invalid)).toEqual([
      expect.stringContaining("requiresAtLeastOneOf"),
    ]);
    expect(() => requestOf(resource, invalid, values)).toThrow(
      "requiresAtLeastOneOf",
    );
  }
});
