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

const SERVICE = "blueprints/cloudflare/fixture.ts";

test("a call that two blueprints list has one method in the service's client, with the errors of both", async () => {
  const notFound = (message: string) => ({
    code: "1",
    kind: "not found" as const,
    message,
    calls: [GET] as [string],
  });
  const a = fixture("cloudflare/fixture/a", {
    name: "A",
    errors: [notFound("No A")],
  });
  const b = fixture("cloudflare/fixture/b", {
    name: "B",
    errors: [notFound("No A"), notFound("No B")],
  });
  const { generated, failed } = await clients([file(a), file(b)]);
  expect(failed).toEqual(new Map());
  expect([...generated.keys()]).toEqual([
    "blueprints/cloudflare/fixture/a.ts",
    "blueprints/cloudflare/fixture/b.ts",
    SERVICE,
  ]);

  const client = generated.get(SERVICE)!;
  expect(client).toContain('} from "./transport.ts";');
  expect(client).toContain(
    "type GetThingInput = { account_id: string; id: string };",
  );
  expect(client.match(/readonly getThing = /g)).toHaveLength(1);
  expect(client.replace(/\s+/g, " ")).toContain(
    'getThing: [ { kind: "not found", code: "1", message: "No A" }, { kind: "not found", code: "1", message: "No B" }, ],',
  );
  expect(client).toContain("export class Fixture {");
  expect(generated.get("blueprints/cloudflare/fixture/b.ts")).not.toContain(
    "getThing",
  );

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
  const source = generated.get(SERVICE)!;
  expect(source).toContain(
    "type PutThingInput = { account_id: string; id: string; size?: number };",
  );
  expect(source).toContain(
    "path: { account_id: input.account_id, id: input.id }",
  );
  expect(source).toContain("body: { id: input.id, size: input.size }");
});

test("a call that sends one name in two places for different values fails to generate its service's client", async () => {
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
        SERVICE,
        `${PUT} sends id in the path and the body with different values. A name in two places must send the same field in each.`,
      ],
    ]),
  );
  // The modules beside the blueprints are still generated.
  expect([...generated.keys()]).toEqual([
    "blueprints/cloudflare/fixture/a.ts",
    "blueprints/cloudflare/fixture/c.ts",
  ]);
});

test("a service's client fails to generate when the module beside one of its blueprints does", async () => {
  // The schema refuses a field whose type has no TypeScript type.
  const a = fixture("cloudflare/fixture/a", {
    name: "A",
    fields: [...fields(), field("blob", { type: "blob" })],
  });
  const b = fixture("cloudflare/fixture/b", { name: "B" });
  const { generated, failed } = await clients([a, b].map(file));
  expect(failed).toEqual(
    new Map([
      [
        "blueprints/cloudflare/fixture/a.ts",
        "no TypeScript type for the blueprint type blob",
      ],
      [
        SERVICE,
        "it imports from blueprints/cloudflare/fixture/a.ts, which can't be generated",
      ],
    ]),
  );
  expect([...generated.keys()]).toEqual(["blueprints/cloudflare/fixture/b.ts"]);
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
  expect(source).toContain('"grid[].colour": ["red", "blue"]');
  expect(source).toContain(
    'export type ThingGridColour = (typeof values)["grid[].colour"][number];',
  );
  const client = generated.get(SERVICE)!;
  expect(client).toContain(
    'import type { ThingGridColour } from "./fixture/a.ts";',
  );
  expect(client).toContain(
    "type GetThingOutput = {\n  result: { grid: Array<Array<{ colour: ThingGridColour }>> };\n};",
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
  expect(source).toContain(
    "export type BucketLocation = (typeof values.location)[number];",
  );
  // A path whose first word is the resource's name doesn't get it twice.
  expect(source).toContain(
    "export type BucketClass = (typeof values.bucketClass)[number];",
  );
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
  expect(source).toContain("export type BucketBucketing = ");
  expect(source).toContain("export type BucketBucket = ");
  expect(source).toContain("export type Bucket2 = ");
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
  expect(source).not.toContain("colour: [");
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
  return generated.get(SERVICE)!.replace(/\s+/g, " ");
}

test("a method always sends the body when the call has body members", async () => {
  const source = await putSource();
  expect(source).toContain(
    "type PutThingInput = { account_id: string; id: string; size?: number };",
  );
  expect(source).toContain("body: { size: input.size },");
  const two = await putSource({
    sends: [
      ...getThing().sends,
      { path: "size", field: "size" },
      { path: "note", type: "string", text: "Optional." },
    ],
  });
  expect(two).toContain("body: { size: input.size, note: input.note },");
});

test("a method sends no body when the call has no body members", async () => {
  const source = await putSource({ sends: getThing().sends });
  expect(source).not.toContain("body:");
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
  expect(generated.get(SERVICE)).toContain(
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
    calls: [
      call(PUT, {
        function: "thing",
        sends: [
          ...getThing().sends,
          { path: "input", field: "input", in: "query" },
        ],
      }),
    ],
  });
  const { failed } = await clients([file(a)]);
  expect(failed).toEqual(
    new Map([[SERVICE, "the client would declare ThingInput more than once"]]),
  );
});

const awsFixture = (id: string, parts: Partial<Blueprint> = {}) =>
  blueprint(id, {
    provider: "AWS",
    service: "Fixture Things",
    fields: [field("id"), field("size", { type: "integer" })],
    calls: [
      call("DescribeThings", {
        sends: [
          { path: "ids[0]", field: "id" },
          { path: "limit", type: "integer" },
        ],
        returns: [{ path: "things[].size", field: "size" }],
      }),
    ],
    ...parts,
  });

test("an AWS service's client has a camelCase method for each call, which sends the input with the SDK's method of that name", async () => {
  const a = awsFixture("aws/fixture/a");
  expect(check(a, [a])).toEqual([]);
  const { generated, failed } = await clients([file(a)]);
  expect(failed).toEqual(new Map());
  const source = generated.get("blueprints/aws/fixture.ts")!;
  expect(source).toContain("export class FixtureThings {");
  // A path that names a list entry makes its member a list.
  expect(source).toContain(
    "type DescribeThingsInput = { ids?: Array<string>; limit?: number };",
  );
  expect(source.replace(/\s+/g, " ")).toContain(
    "(input, options) => this.#client.describeThings(input as never, options),",
  );
  expect(source).toContain(
    "describeThings(input: never, options?: CallOptions): Promise<unknown>;",
  );
});

test("an AWS call that two blueprints give different inputs is refused in both", () => {
  const a = awsFixture("aws/fixture/a", { name: "A" });
  const b = awsFixture("aws/fixture/b", {
    name: "B",
    calls: [
      call("DescribeThings", {
        sends: [{ path: "ids", field: "id" }],
        returns: a.calls[0]!.returns,
      }),
    ],
  });
  const error = `call DescribeThings has different inputs in aws/fixture/a, aws/fixture/b. A call shared by two blueprints must have the same input in each.`;
  expect(check(a, [a, b])).toEqual([error]);
  expect(check(b, [a, b])).toEqual([error]);
});
