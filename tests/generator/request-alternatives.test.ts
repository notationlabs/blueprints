import { expect, test } from "vitest";
import type { Call } from "../../schema/index.d.ts";
import { containerAgreesWithMembers } from "../../cli/lib/checks/functions.ts";
import { toSubject } from "../../cli/lib/checks/subject.ts";
import { callProblems } from "../../cli/lib/queries/calls.ts";
import {
  requestOf,
  sdkRequestOf,
  valueTypes,
} from "../../cli/lib/writers/client-types.ts";
import { blueprint, call, field, file } from "./fixtures.ts";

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

const address = [
  { path: "arn", field: "id" },
  { path: "parent", type: "string" },
  { path: "name", type: "string" },
];
const byIdOrName =
  "{ arn: string; parent?: never; name?: never; } | { arn?: never; parent: string; name: string; }";

test("an ARN and a complete name pair are mutually exclusive, independently of the query inputs", () => {
  const search = call(query.name, {
    ...query,
    sends: [...address, ...query.sends],
    inputChoices: [{ oneOf: [["arn"], ["parent", "name"]] }],
  });
  expect(requestOf(resource, search, values).type).toBe(
    `(${byIdOrName}) & (${requestOf(resource, query, values).type})`,
  );
});

test("each choice requires all members of its selected input, including nested fields", () => {
  const update = call("Update", {
    sends: [
      ...address,
      { path: "add", type: "object" },
      { path: "add.key", field: "key" },
      { path: "remove", type: "string" },
    ],
    inputChoices: [
      { oneOf: [["arn"], ["parent", "name"]] },
      { oneOf: [["add"], ["remove"]] },
    ],
  });
  const index = blueprint("aws/fixture/index", {
    fields: [field("id"), field("key", { requiredBy: [{ call: "Update" }] })],
    calls: [update],
  });
  const subject = toSubject(file(index));
  expect(containerAgreesWithMembers(subject, [subject])).toEqual([]);
  expect(sdkRequestOf(index, update, valueTypes(index))).toBe(
    `(${byIdOrName}) & ({ add: { key: string; }; remove?: never; } | { add?: never; remove: string; })`,
  );
});

test("a required member stays required whenever its optional search input is present", () => {
  const search = call("Search", {
    sends: [
      { path: "text", type: "object" },
      { path: "text.key", field: "key" },
      { path: "vector", type: "list<number>" },
    ],
    requiresAtLeastOneOf: ["text", "vector"],
  });
  const index = blueprint("aws/fixture/index", {
    fields: [field("key", { requiredBy: [{ call: "Search" }] })],
    calls: [search],
  });
  const subject = toSubject(file(index));
  expect(containerAgreesWithMembers(subject, [subject])).toEqual([]);
  expect(sdkRequestOf(index, search, valueTypes(index))).toBe(
    "{ text: { key: string; }; vector?: Array<number>; } | { text?: { key: string; }; vector: Array<number>; }",
  );
});

test("choices reject incomplete definitions and inputs already governed by another rule", () => {
  const invalid: NonNullable<Call["inputChoices"]>[] = [
    [{ oneOf: [["name"]] }],
    [{ oneOf: [["name"], ["missing"]] }],
    [{ oneOf: [["name"], ["scope"]] }],
    [{ oneOf: [["name"], ["name", "parent"]] }],
    [{ oneOf: [["name"], ["arn"]] }, { oneOf: [["parent"], ["arn"]] }],
    [{ oneOf: [["name"], ["vector"]] }],
  ];
  for (const inputChoices of invalid) {
    const entry = {
      ...query,
      sends: [...address, ...query.sends],
      inputChoices,
    };
    expect(callProblems(resource, entry)).toEqual([
      expect.stringContaining("inputChoices"),
    ]);
    expect(() => requestOf(resource, entry, values)).toThrow("inputChoices");
  }
});
