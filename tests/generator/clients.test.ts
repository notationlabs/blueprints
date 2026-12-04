import { expect, test } from "vitest";
import type { Blueprint, Call } from "../../schema/index.d.ts";
import {
  functionsAgree,
  omittedWhenIsInReturns,
} from "../../cli/lib/checks/functions.ts";
import { toSubject } from "../../cli/lib/checks/subject.ts";
import { clients } from "../../cli/lib/writers/clients.ts";
import { blueprint, call, field, file } from "./fixtures.ts";

const GET = "GET /accounts/{account_id}/things/{id}";
const PUT = "PUT /accounts/{account_id}/things/{id}";

const fields = () => [
  field("account_id"),
  field("id"),
  field("size", { type: "integer" }),
];

const getThing = (parts = {}) =>
  call(GET, {
    function: "getThing",
    sends: [
      { path: "account_id", field: "account_id", in: "path" },
      { path: "id", field: "id", in: "path" },
    ],
    returns: [{ path: "result.size", field: "size" }],
    ...parts,
  });

const fixture = (id: string, parts: Partial<Blueprint> = {}) =>
  blueprint(id, { fields: fields(), calls: [getThing()], ...parts });

// The errors of `functionsAgree` for `subject`, with every blueprint in `all`.
function check(subject: Blueprint, all: Blueprint[]) {
  const subjects = all.map((b) => toSubject(file(b)));
  return functionsAgree(subjects[all.indexOf(subject)]!, subjects);
}

test("a call that two blueprints list has its function in the first blueprint's client, and the other client re-exports it", async () => {
  const a = fixture("cloudflare/fixture/a", { name: "A" });
  const b = fixture("cloudflare/fixture/b", { name: "B" });
  const { generated, failed } = await clients([file(a), file(b)]);
  expect(failed).toEqual(new Map());

  const owner = generated.get("blueprints/cloudflare/fixture/a.ts")!;
  expect(owner).toContain(
    'import { call, type CallOptions } from "../transport.ts";',
  );
  expect(owner).toContain(
    "export type GetThingInput = { account_id: string; id: string };",
  );
  expect(owner).toContain("export function getThing(");

  const other = generated.get("blueprints/cloudflare/fixture/b.ts")!;
  expect(other).toContain(
    'export { getThing, type GetThingInput, type GetThingOutput } from "./a.ts";',
  );
  expect(other).not.toContain("export function getThing(");
  expect(other).not.toContain("../transport.ts");
  // Each client still has the errors of the call.
  expect(other).toContain("getThing: []");

  expect(check(a, [a, b])).toEqual([]);
  expect(check(b, [a, b])).toEqual([]);
});

test("a call that two blueprints give different function names is refused in both", () => {
  const a = fixture("cloudflare/fixture/a", { name: "A" });
  const b = fixture("cloudflare/fixture/b", {
    name: "B",
    calls: [getThing({ function: "readThing" })],
  });
  const error = `call ${GET} has different function names in cloudflare/fixture/a, cloudflare/fixture/b: getThing, readThing`;
  expect(check(a, [a, b])).toEqual([error]);
  expect(check(b, [a, b])).toEqual([error]);
});

test("a call that two blueprints give different inputs is refused in both", () => {
  const a = fixture("cloudflare/fixture/a", { name: "A" });
  const b = fixture("cloudflare/fixture/b", {
    name: "B",
    calls: [
      getThing({
        sends: [
          ...getThing().sends,
          { path: "verbose", type: "boolean", in: "query" },
        ],
      }),
    ],
  });
  const error = `call ${GET} has different inputs in cloudflare/fixture/a, cloudflare/fixture/b. A call shared by two blueprints must have the same input in each.`;
  expect(check(a, [a, b])).toEqual([error]);
  expect(check(b, [a, b])).toEqual([error]);
});

test("a call that two blueprints send a member of in different places is refused in both", () => {
  const a = fixture("cloudflare/fixture/a", { name: "A" });
  const b = fixture("cloudflare/fixture/b", {
    name: "B",
    calls: [
      getThing({
        sends: [
          { path: "account_id", field: "account_id", in: "path" },
          { path: "id", field: "id", in: "path" },
          { path: "id", field: "id", in: "query" },
        ],
      }),
    ],
  });
  const error = `call ${GET} has different inputs in cloudflare/fixture/a, cloudflare/fixture/b. A call shared by two blueprints must have the same input in each.`;
  expect(check(a, [a, b])).toEqual([error]);
  expect(check(b, [a, b])).toEqual([error]);
});

test("a call that two blueprints give different outputs is refused in both", () => {
  const a = fixture("cloudflare/fixture/a", { name: "A" });
  const b = fixture("cloudflare/fixture/b", {
    name: "B",
    calls: [getThing({ returns: [{ path: "result.amount", field: "size" }] })],
  });
  const error = `call ${GET} has different outputs in cloudflare/fixture/a, cloudflare/fixture/b. A call shared by two blueprints must have the same output in each.`;
  expect(check(a, [a, b])).toEqual([error]);
  expect(check(b, [a, b])).toEqual([error]);
});

test("two calls with one function name are refused", () => {
  const a = fixture("cloudflare/fixture/a", { name: "A" });
  const b = fixture("cloudflare/fixture/b", {
    name: "B",
    calls: [call(PUT, { function: "getThing", sends: getThing().sends })],
  });
  const error = `calls ${GET} and ${PUT} have the same function name getThing`;
  expect(check(a, [a, b])).toEqual([error]);
  expect(check(b, [a, b])).toEqual([error]);
});

test("a call that sends one field in the path and in the body has one input member, sent in both places", async () => {
  const a = fixture("cloudflare/fixture/a", {
    calls: [
      call(PUT, {
        function: "putThing",
        sends: [
          { path: "account_id", field: "account_id", in: "path" },
          { path: "id", field: "id", in: "path" },
          { path: "id", field: "id" },
          { path: "size", field: "size" },
        ],
      }),
    ],
  });
  expect(check(a, [a])).toEqual([]);
  const { generated } = await clients([file(a)]);
  const source = generated.get("blueprints/cloudflare/fixture/a.ts")!;
  expect(source).toContain(
    "export type PutThingInput = { account_id: string; id: string; size?: number };",
  );
  expect(source).toContain(
    "path: { account_id: input.account_id, id: input.id }",
  );
  expect(source).toContain("body: { id: input.id, size: input.size }");
});

test("a call that sends one name in two places for different values fails to generate its client", async () => {
  const a = fixture("cloudflare/fixture/a", {
    name: "A",
    calls: [
      call(PUT, {
        function: "putThing",
        sends: [
          { path: "account_id", field: "account_id", in: "path" },
          { path: "id", field: "id", in: "path" },
          { path: "id", field: "size" },
        ],
      }),
    ],
  });
  const { generated, failed } = await clients([
    file(a),
    file(fixture("cloudflare/fixture/c", { name: "C" })),
  ]);
  expect(failed).toEqual(
    new Map([
      [
        "blueprints/cloudflare/fixture/a.json",
        `${PUT} sends id in the path and the body with different values. A name in two places must send the same field in each.`,
      ],
    ]),
  );
  expect([...generated.keys()]).toEqual(["blueprints/cloudflare/fixture/c.ts"]);
});

test("a client that re-exports a function from a client that fails to generate fails too", async () => {
  // a's putThing sends id in two places for different values, so a's client
  // fails. b re-exports putThing from a, and c re-exports postThing from b.
  const path = getThing().sends;
  const putThing = call(PUT, { function: "putThing", sends: path });
  const postThing = call("POST /accounts/{account_id}/things", {
    function: "postThing",
    sends: [path[0]!],
  });
  const a = fixture("cloudflare/fixture/a", {
    name: "A",
    calls: [{ ...putThing, sends: [...path, { path: "id", field: "size" }] }],
  });
  const b = fixture("cloudflare/fixture/b", {
    name: "B",
    calls: [putThing, postThing],
  });
  const c = fixture("cloudflare/fixture/c", { name: "C", calls: [postThing] });
  const d = fixture("cloudflare/fixture/d", { name: "D" });
  const { generated, failed } = await clients([a, b, c, d].map(file));
  expect([...failed.keys()]).toEqual([
    "blueprints/cloudflare/fixture/a.json",
    "blueprints/cloudflare/fixture/b.json",
    "blueprints/cloudflare/fixture/c.json",
  ]);
  expect(failed.get("blueprints/cloudflare/fixture/b.json")).toBe(
    "it re-exports functions from the clients of blueprints/cloudflare/fixture/a.json, which can't be generated",
  );
  expect(failed.get("blueprints/cloudflare/fixture/c.json")).toBe(
    "it re-exports functions from the clients of blueprints/cloudflare/fixture/b.json, which can't be generated",
  );
  expect([...generated.keys()]).toEqual(["blueprints/cloudflare/fixture/d.ts"]);
});

test("a field with values inside a list of lists of objects has its value type", async () => {
  const a = fixture("cloudflare/fixture/a", {
    fields: [
      ...fields(),
      field("grid", {
        type: "list<list<object>>",
        role: "output",
        readCall: GET,
        fields: [
          field("colour", {
            type: "enum",
            values: ["red", "blue"],
            role: "output",
            readCall: GET,
          }),
        ],
      }),
    ],
    calls: [
      getThing({
        returns: [{ path: "result.grid", field: "grid" }],
      }),
    ],
  });
  expect(check(a, [a])).toEqual([]);
  const { generated, failed } = await clients([file(a)]);
  expect(failed).toEqual(new Map());
  const source = generated.get("blueprints/cloudflare/fixture/a.ts")!;
  expect(source).toContain('export type ThingGridColour = "red" | "blue";');
  expect(source).toContain(
    "export type GetThingOutput = {\n  result: { grid: Array<Array<{ colour: ThingGridColour }>> };\n};",
  );
});

test("a value type's name starts with the resource's name, so that it doesn't hide a global", async () => {
  const a = fixture("cloudflare/fixture/a", {
    name: "Bucket",
    fields: [
      ...fields(),
      field("location", { type: "enum", values: ["EU"] }),
      field("bucketClass", { type: "enum", values: ["A"] }),
    ],
  });
  expect(check(a, [a])).toEqual([]);
  const { generated } = await clients([file(a)]);
  const source = generated.get("blueprints/cloudflare/fixture/a.ts")!;
  expect(source).toContain('export type BucketLocation = "EU";');
  // A path whose first word is the resource's name doesn't get it twice.
  expect(source).toContain('export type BucketClass = "A";');
});

test("a value type's name has the resource's name when the path only starts with its letters or is its name", async () => {
  const a = fixture("cloudflare/fixture/a", {
    name: "Bucket",
    fields: [
      ...fields(),
      field("bucketing", { type: "enum", values: ["on"] }),
      field("bucket", { type: "enum", values: ["b"] }),
      field("bucket2", { type: "enum", values: ["2"] }),
    ],
  });
  const { generated, failed } = await clients([file(a)]);
  expect(failed).toEqual(new Map());
  const source = generated.get("blueprints/cloudflare/fixture/a.ts")!;
  expect(source).toContain('export type BucketBucketing = "on";');
  expect(source).toContain('export type BucketBucket = "b";');
  expect(source).toContain('export type Bucket2 = "2";');
});

test("a field with an empty values list has no value type, and is typed by its type", async () => {
  const a = fixture("cloudflare/fixture/a", {
    fields: [
      ...fields(),
      // The schema refuses an empty values list. The type says so too.
      field("colour", { values: [] as unknown as [string] }),
    ],
  });
  const { generated, failed } = await clients([file(a)]);
  expect(failed).toEqual(new Map());
  const source = generated.get("blueprints/cloudflare/fixture/a.ts")!;
  expect(source).not.toContain("ThingColour");
  expect(source).toContain("colour?: string;");
});

test("a call that two blueprints give the same input and output with members in another order is accepted", () => {
  const sizes = [
    ...fields(),
    field("colour", { type: "enum", values: ["red", "blue"] }),
  ];
  const sends = getThing().sends;
  const returns = [
    { path: "result.size", field: "size" },
    { path: "result.colour", field: "colour" },
  ];
  const a = fixture("cloudflare/fixture/a", {
    name: "A",
    fields: sizes,
    calls: [getThing({ returns })],
  });
  const b = fixture("cloudflare/fixture/b", {
    name: "B",
    fields: [
      ...fields(),
      field("colour", { type: "enum", values: ["blue", "red"] }),
    ],
    calls: [
      getThing({
        sends: [...sends].reverse(),
        returns: [...returns].reverse(),
      }),
    ],
  });
  expect(check(a, [a, b])).toEqual([]);
  expect(check(b, [a, b])).toEqual([]);
});

test("a call that sends a multipart body in one blueprint and not in another is refused in both", () => {
  const a = fixture("cloudflare/fixture/a", { name: "A" });
  const b = fixture("cloudflare/fixture/b", {
    name: "B",
    calls: [
      getThing({
        sends: [
          ...getThing().sends,
          { path: "file", type: "string", in: "part" },
        ],
      }),
    ],
  });
  const error = `call ${GET} sends a multipart body in cloudflare/fixture/b and not in cloudflare/fixture/a. A call shared by two blueprints must send its body the same way in each.`;
  expect(check(a, [a, b])).toEqual([error]);
  expect(check(b, [a, b])).toEqual([error]);
});

// The source of a's client, whose one call is PUT with `parts`, and which
// sends `size` in the body. Each run of white space is one space.
async function putSource(parts: Partial<Call> = {}) {
  const a = fixture("cloudflare/fixture/a", {
    calls: [
      call(PUT, {
        function: "putThing",
        sends: [...getThing().sends, { path: "size", field: "size" }],
        ...parts,
      }),
    ],
  });
  const { generated, failed } = await clients([file(a)]);
  expect(failed).toEqual(new Map());
  return generated
    .get("blueprints/cloudflare/fixture/a.ts")!
    .replace(/\s+/g, " ");
}

test("a function sends no body when the input has none of the body's members", async () => {
  const source = await putSource();
  expect(source).toContain(
    "export type PutThingInput = { account_id: string; id: string; size?: number };",
  );
  expect(source).toContain(
    "body: input.size === undefined ? undefined : { size: input.size },",
  );
});

test("a function sends the body when the input must have one of its members", async () => {
  const source = await putSource({
    sends: [
      ...getThing().sends,
      { path: "size", field: "size" },
      { path: "note", type: "string", text: "Optional." },
    ],
  });
  expect(source).toContain(
    "body: input.size === undefined && input.note === undefined ? undefined : { size: input.size, note: input.note },",
  );
  const required = fixture("cloudflare/fixture/a", {
    fields: [
      field("account_id"),
      field("id"),
      field("size", {
        type: "integer",
        createCall: PUT,
        required: [{ call: PUT }],
      }),
    ],
    calls: [
      call(PUT, {
        function: "putThing",
        sends: [...getThing().sends, { path: "size", field: "size" }],
      }),
    ],
  });
  const { generated } = await clients([file(required)]);
  expect(generated.get("blueprints/cloudflare/fixture/a.ts")).toContain(
    "body: { size: input.size },",
  );
});

test("the function of a call that needs a body always sends one, and sends {} when the call has no body members", async () => {
  const source = await putSource({ needsBody: true });
  expect(source).toContain("body: { size: input.size },");
  const empty = await putSource({ needsBody: true, sends: getThing().sends });
  expect(empty).toContain("body: {} }");
});

test("a call that needs a body in one blueprint and not in another is refused in both", () => {
  const put = (parts: Partial<Call> = {}) =>
    call(PUT, { function: "putThing", sends: getThing().sends, ...parts });
  const a = fixture("cloudflare/fixture/a", { name: "A", calls: [put()] });
  const b = fixture("cloudflare/fixture/b", {
    name: "B",
    calls: [put({ needsBody: true })],
  });
  const error = `call ${PUT} has different inputs in cloudflare/fixture/a, cloudflare/fixture/b. A call shared by two blueprints must have the same input in each.`;
  expect(check(a, [a, b])).toEqual([error]);
  expect(check(b, [a, b])).toEqual([error]);
});

test("a returned path that maps no field is optional only when it has omittedWhen", async () => {
  const a = fixture("cloudflare/fixture/a", {
    calls: [
      getThing({
        returns: [
          { path: "result.size", field: "size" },
          {
            path: "result_info.cursor",
            type: "string",
            omittedWhen: "Last page.",
          },
          { path: "result_info.total_count", type: "integer" },
        ],
      }),
    ],
  });
  const { generated } = await clients([file(a)]);
  expect(generated.get("blueprints/cloudflare/fixture/a.ts")).toContain(
    "result_info: { cursor?: string; total_count: number };",
  );
});

test("omittedWhen on a path in a call's sends is refused", () => {
  const a = fixture("cloudflare/fixture/a", {
    calls: [
      getThing({
        sends: [
          ...getThing().sends,
          { path: "cursor", type: "string", in: "query", omittedWhen: "x" },
        ],
      }),
    ],
  });
  const subject = toSubject(file(a));
  expect(omittedWhenIsInReturns(subject, [subject])).toEqual([
    `call ${GET} sends cursor with omittedWhen, which only a path in returns has`,
  ]);
});

test("a client that would declare a name twice fails to generate", async () => {
  const a = fixture("cloudflare/fixture/a", {
    name: "Thing",
    fields: [...fields(), field("input", { type: "enum", values: ["x"] })],
    calls: [call(PUT, { function: "thing", sends: getThing().sends })],
  });
  const { failed } = await clients([file(a)]);
  expect(failed).toEqual(
    new Map([
      [
        "blueprints/cloudflare/fixture/a.json",
        "the client would declare ThingInput more than once",
      ],
    ]),
  );
});
