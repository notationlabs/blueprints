import fs from "node:fs";
import { expect, test } from "vitest";
import type { Blueprint, Call, Field } from "../../schema/index.d.ts";
import { schemaErrors } from "../../cli/lib/checks/schema.ts";
import { callProblems } from "../../cli/lib/queries/calls.ts";
import { clients } from "../../cli/lib/writers/clients.ts";
import { blueprint, call, field, file } from "./fixtures.ts";

// A blueprint that the schema accepts, with its first field's type `type`.
function withType(type: string) {
  const json = JSON.parse(
    fs.readFileSync("blueprints/cloudflare/r2/bucket.json", "utf8"),
  ) as Blueprint;
  json.fields[0]!.type = type;
  return json;
}

test("the schema takes timestamp and number as a field's type, and as the entries of a list or map", () => {
  for (const type of [
    "timestamp",
    "number",
    "list<timestamp>",
    "list<number>",
    "map<string, timestamp>",
    "map<string, number>",
  ]) {
    expect(schemaErrors(withType(type))).toEqual([]);
  }
  expect(schemaErrors(withType("double"))).toEqual([
    expect.stringMatching(/^fields\[0\]\.type: Invalid string/),
  ]);
});

const fields = (): Field[] => [
  field("id"),
  field("created", { type: "timestamp", role: "output", readCall: "GET" }),
  field("expires", { type: "timestamp", createCall: "PUT" }),
  field("rate", { type: "number", createCall: "PUT" }),
  field("rates", { type: "list<number>", createCall: "PUT" }),
];

// The generated modules of a blueprint with timestamp and number fields,
// whose calls are `put` and `get`, with each run of white space as one space.
async function generate(id: string, put: Call, get: Call) {
  const b = blueprint(id, {
    provider: id.startsWith("aws/") ? "AWS" : "Cloudflare",
    fields: fields(),
    calls: [put, get],
  });
  const { generated, failed } = await clients([file(b)], () => ({
    package: "@aws-sdk/client-fixture",
    client: "FixtureClient",
  }));
  expect(failed).toEqual(new Map());
  return new Map(
    [...generated].map(([path, text]) => [path, text.replace(/\s+/g, " ")]),
  );
}

test("an AWS call takes and returns a timestamp as a Date, which is what the AWS SDK takes and returns", async () => {
  const generated = await generate(
    "aws/fixture/thing",
    call("PutThing", {
      sends: [
        { path: "Id", field: "id" },
        { path: "Expires", field: "expires" },
        { path: "From", type: "timestamp" },
      ],
    }),
    call("GetThing", {
      sends: [{ path: "Id", field: "id" }],
      returns: [
        { path: "Created", field: "created" },
        { path: "Seen", type: "list<timestamp>" },
      ],
    }),
  );
  const client = generated.get("blueprints/aws/fixture/index.ts")!;
  expect(client).toContain(
    "type PutThingInput = { Id?: string; Expires?: Date; From?: Date };",
  );
  expect(client).toContain(
    "type GetThingOutput = { Created: Date; Seen: Array<Date> };",
  );
  expect(generated.get("blueprints/aws/fixture/thing.ts")).toContain(
    "created?: Date; expires?: Date;",
  );
});

test("a Cloudflare call sends and answers a timestamp as the string of its JSON", async () => {
  const generated = await generate(
    "cloudflare/fixture/thing",
    call("PUT /things/{id}", {
      function: "putThing",
      sends: [
        { path: "id", field: "id", in: "path" },
        { path: "expires", field: "expires" },
        { path: "from", type: "timestamp", in: "query" },
      ],
    }),
    call("GET /things/{id}", {
      function: "getThing",
      sends: [{ path: "id", field: "id", in: "path" }],
      returns: [{ path: "result.created", field: "created" }],
    }),
  );
  const client = generated.get("blueprints/cloudflare/fixture.ts")!;
  expect(client).toContain(
    "type PutThingInput = { id: string; expires?: string; from?: string };",
  );
  expect(client).toContain("type GetThingOutput = { created: string };");
  expect(generated.get("blueprints/cloudflare/fixture/thing.ts")).toContain(
    "created?: string; expires?: string;",
  );
});

test("a number is a TypeScript number, in a list too", async () => {
  const generated = await generate(
    "aws/fixture/thing",
    call("PutThing", {
      sends: [
        { path: "Id", field: "id" },
        { path: "Rate", field: "rate" },
        { path: "Rates", field: "rates" },
        { path: "Scale", type: "number" },
      ],
    }),
    call("GetThing", { sends: [{ path: "Id", field: "id" }] }),
  );
  expect(generated.get("blueprints/aws/fixture/index.ts")).toContain(
    "type PutThingInput = { Id?: string; Rate?: number; Rates?: Array<number>; Scale?: number; };",
  );
});

test("a const of a number takes a fraction, and a const of an integer doesn't", () => {
  const b = blueprint("cloudflare/fixture/thing");
  const put = (type: string) =>
    call("PUT /things/{id}", {
      function: "putThing",
      sends: [{ path: "rate", type, const: 1.5 }],
    });
  expect(callProblems(b, put("number"))).toEqual([]);
  expect(callProblems(b, put("integer"))).toEqual([
    "sends rate with const 1.5, which isn't a value of its type integer.",
  ]);
});
