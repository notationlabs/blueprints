import { expect, test } from "vitest";
import type { Field } from "../../schema/index.d.ts";
import { clients } from "../../cli/lib/writers/clients.ts";
import { blueprint, call, field, file } from "./fixtures.ts";

const GET = "GET /things/{id}";
const POST = "POST /things";
const PUT = "PUT /things/{id}";

// The modules generated from a Cloudflare blueprint with `fields`, which POST
// creates, PUT changes and unsets, and GET reads, with whitespace collapsed.
async function generate(fields: Field[]) {
  const b = blueprint("cloudflare/fixture/thing", {
    fields: [
      field("id"),
      ...fields.map((f) => ({
        ...f,
        createCall: POST,
        changeCall: PUT,
        unsetCall: f.unsetRequest ? PUT : undefined,
        readCall: GET,
      })),
    ],
    calls: [
      call(POST, {
        function: "createThing",
        sends: fields.map((f) => ({ path: f.name, field: f.name })),
      }),
      call(GET, {
        function: "getThing",
        sends: [{ path: "id", field: "id", in: "path" }],
        returns: fields.map((f) => ({
          path: `result.${f.name}`,
          field: f.name,
        })),
      }),
      call(PUT, {
        function: "putThing",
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

test("the unsetCall's input takes the value that unsetRequest sends when the field's values don't list it, and the other types don't", async () => {
  const { client, resource } = await generate([
    field("version", {
      type: "enum",
      values: ["1.0", "2.0"],
      unsetRequest: { value: '""' },
    }),
  ]);
  expect(client).toContain(
    'type PutThingInput = { id: string; version?: thing.ThingVersion | "" };',
  );
  expect(client).toContain(
    "type CreateThingInput = { version?: thing.ThingVersion };",
  );
  expect(client).toContain(
    "type GetThingOutput = { version?: thing.ThingVersion };",
  );
  expect(resource).toContain("version?: ThingVersion }");
});

test("a value that the field's type already takes leaves the unsetCall's input as it is", async () => {
  const { client } = await generate([
    field("level", {
      type: "enum",
      values: ["ERROR", "OFF"],
      unsetRequest: { value: '"OFF"' },
    }),
    field("description", { unsetRequest: { value: '""' } }),
    field("count", { type: "integer", unsetRequest: { value: "0" } }),
    field("enabled", { type: "boolean", unsetRequest: { value: "false" } }),
    field("tags", { type: "list<string>", unsetRequest: { value: "[]" } }),
    field("config", {
      type: "object",
      fields: [field("arn")],
      unsetRequest: { value: '{"arn":""}' },
    }),
  ]);
  expect(client).toContain(
    "type PutThingInput = { id: string; level?: thing.ThingLevel; description?: string; count?: number; enabled?: boolean; tags?: Array<string>; config?: { arn?: string }; };",
  );
});

test("null, or a value of another type, is added to the unsetCall's input", async () => {
  const { client } = await generate([
    field("expires", { type: "timestamp", unsetRequest: { value: "null" } }),
    field("count", { type: "integer", unsetRequest: { value: '""' } }),
    field("size", {
      type: "integer",
      values: ["1", "2"],
      unsetRequest: { value: "0" },
    }),
  ]);
  expect(client).toContain(
    'type PutThingInput = { id: string; expires?: string | null; count?: number | ""; size?: thing.ThingSize | 0; };',
  );
});

test("a field inside an object takes its unset value in the unsetCall's input", async () => {
  const { client } = await generate([
    field("settings", {
      type: "object",
      fields: [
        field("mode", {
          type: "enum",
          values: ["a", "b"],
          changeCall: PUT,
          unsetCall: PUT,
          unsetRequest: { value: '""' },
        }),
      ],
    }),
  ]);
  expect(client).toContain(
    'type PutThingInput = { id: string; settings?: { mode?: thing.ThingSettingsMode | "" }; };',
  );
  expect(client).toContain(
    "type CreateThingInput = { settings?: { mode?: thing.ThingSettingsMode }; };",
  );
});
