import fs from "node:fs";
import { expect, test } from "vitest";
import type { Blueprint, Field } from "../../schema/index.d.ts";
import { schemaErrors } from "../../cli/lib/checks/schema.ts";
import { callProblems } from "../../cli/lib/queries/calls.ts";
import { clients } from "../../cli/lib/writers/clients.ts";
import { blueprint, call, field, file } from "./fixtures.ts";

// A valid blueprint whose first field has `parts` in place of its own.
function withField(parts: Partial<Field>) {
  const json = JSON.parse(
    fs.readFileSync("blueprints/cloudflare/r2/bucket.json", "utf8"),
  ) as Blueprint;
  json.fields[0] = { ...json.fields[0]!, ...parts };
  return json;
}

test("the schema takes a map of maps of a scalar as a field's type, and no deeper nesting", () => {
  for (const type of [
    "map<string, map<string, string>>",
    "map<string, map<string, enum>>",
    "map<string, map<string, json>>",
  ]) {
    expect(schemaErrors(withField({ type }))).toEqual([]);
  }
  for (const type of [
    "map<string, map<string, map<string, string>>>",
    "list<map<string, string>>",
    "map<string, list<string>>",
    "map<string, map<integer, string>>",
  ]) {
    expect(schemaErrors(withField({ type }))).toEqual([
      expect.stringMatching(/^fields\[0\]\.type: Invalid string/),
    ]);
  }
});

test("a map of maps of objects needs the fields of its objects", () => {
  const type = "map<string, map<string, object>>";
  expect(schemaErrors(withField({ type, fields: [field("name")] }))).toEqual(
    [],
  );
  expect(schemaErrors(withField({ type }))).toEqual([
    expect.stringContaining("`fields` is required when `type` is `object`"),
  ]);
});

const GET = "GET /things/{id}";
const PUT = "PUT /things/{id}";

// The modules generated from a Cloudflare blueprint with `fields`, whose GET
// returns and PUT sends each of them, with whitespace collapsed.
async function generate(fields: Field[]) {
  const b = blueprint("cloudflare/fixture/thing", {
    fields: [field("id"), ...fields],
    calls: [
      call(GET, {
        clientFunction: "getThing",
        sends: [{ path: "id", field: "id", in: "path" }],
        returns: fields.map((f) => ({
          path: `result.${f.name}`,
          field: f.name,
        })),
      }),
      call(PUT, {
        clientFunction: "putThing",
        sends: [
          { path: "id", field: "id", in: "path" },
          ...fields.map((f) => ({ path: f.name, field: f.name })),
        ],
      }),
    ],
  });
  const { generated, failed } = await clients([file(b)]);
  expect(failed).toEqual(new Map());
  const collapse = (text: string) => text.replace(/\s+/g, " ");
  return {
    client: collapse(generated.get("blueprints/cloudflare/fixture.ts")!),
    resource: collapse(
      generated.get("blueprints/cloudflare/fixture/thing.ts")!,
    ),
  };
}

test("a map of maps is a record of records in the resource, a request and a response", async () => {
  const { client, resource } = await generate([
    field("responses", {
      type: "map<string, map<string, string>>",
      returnedBy: [GET],
      setOnCreateBy: [PUT],
      readWhenNeverSet: { omitted: true },
    }),
  ]);
  expect(resource).toContain(
    "responses?: Record<string, Record<string, string>>;",
  );
  expect(client).toContain(
    "type PutThingInput = { id: string; responses?: Record<string, Record<string, string>>; };",
  );
  expect(client).toContain(
    "type GetThingOutput = { responses?: Record<string, Record<string, string>>; };",
  );
});

test("the values of a map of maps type its innermost entries, and the objects of one have their fields", async () => {
  const { client, resource } = await generate([
    field("modes", {
      type: "map<string, map<string, enum>>",
      values: ["on", "off"],
      returnedBy: [GET],
    }),
    field("limits", {
      type: "map<string, map<string, object>>",
      returnedBy: [GET],
      fields: [field("max", { type: "integer", returnedBy: [GET] })],
    }),
  ]);
  expect(resource).toContain('modes: ["on", "off"]');
  expect(resource).toContain(
    "modes?: Record<string, Record<string, ThingModes>>; limits?: Record<string, Record<string, { max?: number }>>;",
  );
  expect(client).toContain(
    "modes?: Record<string, Record<string, thing.ThingModes>>; limits?: Record<string, Record<string, { max?: number }>>;",
  );
});

test("a map of maps of json is refused in the query, as a list or map of json is", () => {
  const b = blueprint("cloudflare/fixture/thing");
  expect(
    callProblems(
      b,
      call(PUT, {
        clientFunction: "putThing",
        sends: [
          { path: "id", field: "id", in: "path" },
          { path: "meta", type: "map<string, map<string, json>>", in: "query" },
        ],
      }),
    ),
  ).toEqual([
    "sends meta in the query, a map<string, map<string, json>>. A list or map of json is sent only in the body or a part.",
  ]);
});
