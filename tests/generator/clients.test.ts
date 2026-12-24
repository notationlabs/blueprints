import { expect, test } from "vitest";
import type { Blueprint, Call, Field } from "../../schema/index.d.ts";
import {
  callsHaveOneBlueprint,
  containerAgreesWithMembers,
  omittedFromResponseWhenIsInReturns,
  requiredIsInSends,
  unmappedMembersFit,
} from "../../cli/lib/checks/functions.ts";
import { requiredCallsSend } from "../../cli/lib/checks/fields.ts";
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
    clientFunction: "getThing",
    sends: [
      { path: "account_id", field: "account_id", in: "path" },
      { path: "id", field: "id", in: "path" },
    ],
    returns: [{ path: "result.size", field: "size" }],
    ...parts,
  });

const fixture = (id: string, parts: Partial<Blueprint> = {}) =>
  blueprint(id, { fields: fields(), calls: [getThing()], ...parts });

// The errors of `callsHaveOneBlueprint` for `subject`, with every blueprint
// in `all`.
function check(subject: Blueprint, all: Blueprint[]) {
  const subjects = all.map((b) => toSubject(file(b)));
  return callsHaveOneBlueprint(subjects[all.indexOf(subject)]!, subjects);
}

const SERVICE = "blueprints/cloudflare/fixture.ts";

test("a call that two blueprints list fails to generate its service's client", async () => {
  const a = fixture("cloudflare/fixture/a", { name: "A" });
  const b = fixture("cloudflare/fixture/b", { name: "B" });
  const { generated, failed } = await clients([file(a), file(b)]);
  expect(failed).toEqual(
    new Map([
      [
        SERVICE,
        `cloudflare/fixture/a and cloudflare/fixture/b both list the call ${GET}. A call can have only one blueprint in its service.`,
      ],
    ]),
  );
  expect([...generated.keys()]).toEqual([
    "blueprints/cloudflare/fixture/a.ts",
    "blueprints/cloudflare/fixture/b.ts",
  ]);
});

test("a call that two blueprints list is refused in both, even when they agree", () => {
  const a = fixture("cloudflare/fixture/a", { name: "A" });
  const b = fixture("cloudflare/fixture/b", { name: "B" });
  const error = `call ${GET} is listed more than once, in cloudflare/fixture/a, cloudflare/fixture/b. A call can have only one blueprint in its service.`;
  expect(check(a, [a, b])).toEqual([error]);
  expect(check(b, [a, b])).toEqual([error]);
});

test("two calls with one function name are refused", () => {
  const a = fixture("cloudflare/fixture/a", { name: "A" });
  const b = fixture("cloudflare/fixture/b", {
    name: "B",
    calls: [call(PUT, { clientFunction: "getThing", sends: getThing().sends })],
  });
  const error = `calls ${GET} and ${PUT} have the same function name getThing`;
  expect(check(a, [a, b])).toEqual([error]);
  expect(check(b, [a, b])).toEqual([error]);
});

test("a call that sends one field in the path and in the body has one input member, sent in both places", async () => {
  const a = fixture("cloudflare/fixture/a", {
    calls: [
      call(PUT, {
        clientFunction: "putThing",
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
        clientFunction: "putThing",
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
        returnedBy: [GET],
        fields: [
          field("colour", {
            type: "enum",
            values: ["red", "blue"],
            role: "output",
            returnedBy: [GET],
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
  expect(client).toContain('import type * as thing from "./fixture/a.ts";');
  // A method returns the `result` of Cloudflare's answer.
  expect(client.replace(/\s+/g, " ")).toContain(
    "type GetThingOutput = { grid: Array<Array<{ colour: thing.ThingGridColour }>>; };",
  );
});

test("a blueprint whose name in camelCase is a reserved word is imported as a namespace with an underscore", async () => {
  const a = fixture("cloudflare/fixture/a", {
    name: "Function",
    fields: [...fields(), field("mode", { type: "enum", values: ["on"] })],
  });
  const { generated, failed } = await clients([file(a)]);
  expect(failed).toEqual(new Map());
  const client = generated.get(SERVICE)!;
  expect(client).toContain('import type * as function_ from "./fixture/a.ts";');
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

// The source of a's client, whose one call is PUT with `parts`, and which
// sends `size` in the body. Each run of white space is one space.
async function putSource(parts: Partial<Call> = {}) {
  const a = fixture("cloudflare/fixture/a", {
    calls: [
      call(PUT, {
        clientFunction: "putThing",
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

test("an unmapped enum with values is typed as their union", async () => {
  const source = await putSource({
    sends: [
      ...getThing().sends,
      { path: "scope", type: "enum", values: ["ACCOUNT", "RESOURCE"] },
    ],
  });
  expect(source).toContain(
    'type PutThingInput = { account_id: string; id: string; scope?: "ACCOUNT" | "RESOURCE"; };',
  );
});

test("an unmapped list of enums with values is typed as a list of their union", async () => {
  const source = await putSource({
    sends: [
      ...getThing().sends,
      { path: "scopes", type: "list<enum>", values: ["ACCOUNT", "RESOURCE"] },
    ],
  });
  expect(source).toContain(
    'type PutThingInput = { account_id: string; id: string; scopes?: Array<"ACCOUNT" | "RESOURCE">; };',
  );
});

test("a binary name is typed as bytes", async () => {
  const source = await putSource({
    sends: [...getThing().sends, { path: "zip", type: "binary" }],
  });
  expect(source).toContain(
    "type PutThingInput = { account_id: string; id: string; zip?: Uint8Array; };",
  );
});

test("a method sends no body when the call has no body members", async () => {
  const source = await putSource({ sends: getThing().sends });
  expect(source).not.toContain("body:");
});

test("a null result_info leaves the cursor and other result fields on the response itself", async () => {
  const a = fixture("cloudflare/fixture/a", {
    calls: [
      getThing({
        returns: [
          { path: "result.size", field: "size" },
          {
            path: "result.nextCursor",
            type: "string",
            omittedFromResponseWhen: "Last page.",
          },
          {
            path: "result_info",
            type: "object",
            nullWhen: "The request succeeds.",
          },
        ],
      }),
    ],
  });
  const { generated } = await clients([file(a)]);
  const source = generated.get(SERVICE)!;
  expect(source).toContain(
    "type GetThingOutput = { size?: number; nextCursor?: string }",
  );
  expect(source).not.toContain("pagedMethod");
  expect(source).not.toContain("result_info");
});

test("a returned path that maps no field is optional only when it has omittedFromResponseWhen", async () => {
  const a = fixture("cloudflare/fixture/a", {
    calls: [
      getThing({
        returns: [
          { path: "result.size", field: "size" },
          {
            path: "result_info.cursor",
            type: "string",
            omittedFromResponseWhen: "Last page.",
          },
          { path: "result_info.total_count", type: "integer" },
        ],
      }),
    ],
  });
  const { generated } = await clients([file(a)]);
  expect(generated.get(SERVICE)).toContain("`{ result, result_info }`");
  expect(generated.get(SERVICE)).toContain(
    "result_info: { cursor?: string; total_count: number };",
  );
});

test("a returned path that maps no field can be null only when it has nullWhen, whether its value is a scalar, an enum or a list of objects", async () => {
  const a = fixture("cloudflare/fixture/a", {
    calls: [
      getThing({
        returns: [
          { path: "result.size", field: "size" },
          { path: "result.label", type: "string", nullWhen: "x" },
          {
            path: "result.category",
            type: "enum",
            values: ["a", "b"],
            nullWhen: "x",
          },
          { path: "result.notes", type: "list<object>", nullWhen: "x" },
          { path: "result.notes[].code", type: "integer", nullWhen: "x" },
          { path: "result.notes[].text", type: "string" },
          {
            path: "result.cursor",
            type: "string",
            omittedFromResponseWhen: "x",
            nullWhen: "x",
          },
        ],
      }),
    ],
  });
  const { generated, failed } = await clients([file(a)]);
  expect(failed).toEqual(new Map());
  expect(generated.get(SERVICE)!.replace(/\s+/g, " ")).toContain(
    'label: string | null; category: "a" | "b" | null; notes: Array<{ code: number | null; text: string }> | null; cursor?: string | null;',
  );
});

test("omittedFromResponseWhen on a path in a call's sends is refused", () => {
  const a = fixture("cloudflare/fixture/a", {
    calls: [
      getThing({
        sends: [
          ...getThing().sends,
          {
            path: "cursor",
            type: "string",
            in: "query",
            omittedFromResponseWhen: "x",
          },
        ],
      }),
    ],
  });
  const subject = toSubject(file(a));
  expect(omittedFromResponseWhenIsInReturns(subject, [subject])).toEqual([
    `call ${GET} sends cursor with omittedFromResponseWhen, which only a path in returns has`,
  ]);
});

// The SDK of the fixture AWS service, which has no package to read it from.
const fixtureSdk = () => ({
  package: "@aws-sdk/client-fixture-things",
  client: "FixtureThingsClient",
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

test("an AWS service's client has a camelCase method for each call, which sends the input as the SDK's command of that name", async () => {
  const a = awsFixture("aws/fixture/a");
  expect(check(a, [a])).toEqual([]);
  const { generated, failed } = await clients([file(a)], fixtureSdk);
  expect(failed).toEqual(new Map());
  const source = generated.get("blueprints/aws/fixture/index.ts")!;
  // The client is the root module of the service's package, beside a copy of
  // the AWS clients' shared module.
  expect(source).toContain('export * from "@notation/blueprints-core";');
  expect(source).toContain('from "./client.ts";');
  expect(generated.get("blueprints/aws/fixture/client.ts")).toContain(
    "export class AwsClient",
  );
  expect(source.replace(/\s+/g, " ")).toContain(
    'import { FixtureThingsClient, DescribeThingsCommand, } from "@aws-sdk/client-fixture-things";',
  );
  expect(source.replace(/\s+/g, " ")).toContain(
    "export class FixtureThings extends AwsClient { constructor(options: AwsClientOptions = {}) { super(new FixtureThingsClient(sdkOptions(options)), options); }",
  );
  // A path that names a list entry makes its member a list.
  expect(source).toContain(
    "type DescribeThingsInput = { ids?: Array<string>; limit?: number };",
  );
  expect(source.replace(/\s+/g, " ")).toContain(
    "(input) => new DescribeThingsCommand(input),",
  );
});

test("an AWS service's client sends its calls with the client class of the SDK package that it is given, which the service's name needn't give", async () => {
  const a = awsFixture("aws/sfn/a", { service: "Step Functions" });
  const { generated, failed } = await clients([file(a)], () => ({
    package: "@aws-sdk/client-sfn",
    client: "SFNClient",
  }));
  expect(failed).toEqual(new Map());
  const source = generated
    .get("blueprints/aws/sfn/index.ts")!
    .replace(/\s+/g, " ");
  expect(source).toContain(
    'import { SFNClient, DescribeThingsCommand } from "@aws-sdk/client-sfn";',
  );
  expect(source).toContain("export class StepFunctions extends AwsClient {");
  expect(source).toContain(
    "super(new SFNClient(sdkOptions(options)), options)",
  );
});

test("an AWS service's client fails to generate when its SDK can't be read", async () => {
  const a = awsFixture("aws/fixture/a");
  const { failed } = await clients([file(a)], () => {
    throw new Error("no SDK");
  });
  expect(failed.get("blueprints/aws/fixture/index.ts")).toBe("no SDK");
});

test("a request member is required when the field's required names the call, even when the call doesn't set the field, or when an unmapped name has required", async () => {
  const a = awsFixture("aws/fixture/a", {
    fields: [
      field("id", { role: "output", requiredBy: [{ call: "DeleteThing" }] }),
      field("size", { type: "integer" }),
    ],
    calls: [
      call("DescribeThings", {
        sends: [{ path: "ids[0]", field: "id" }],
        returns: [{ path: "things[].size", field: "size" }],
      }),
      call("DeleteThing", {
        sends: [
          { path: "thingId", field: "id" },
          { path: "reason", type: "string", required: true },
          { path: "note", type: "string" },
        ],
      }),
    ],
  });
  const { generated, failed } = await clients([file(a)], fixtureSdk);
  expect(failed).toEqual(new Map());
  const source = generated
    .get("blueprints/aws/fixture/index.ts")!
    .replace(/\s+/g, " ");
  expect(source).toContain(
    "type DeleteThingInput = { thingId: string; reason: string; note?: string; };",
  );
  // Only the calls that the field's required names require it.
  expect(source).toContain(
    "type DescribeThingsInput = { ids?: Array<string> };",
  );
});

test("an AWS call sends a top-level member whose field has requiredWhen, and that its request can leave out, as undefined before the input, so that an SDK type that always requires it still checks the input", async () => {
  const a = awsFixture("aws/fixture/a", {
    fields: [
      field("id"),
      field("kind"),
      field("size", {
        type: "integer",
        requiredBy: [{ call: "UpdateThing" }],
        requiredWhen: { field: "kind", is: ["big"] },
      }),
    ],
    calls: [
      call("CreateThing", {
        sends: [
          { path: "kind", field: "kind" },
          { path: "size", field: "size" },
        ],
      }),
      call("UpdateThing", {
        sends: [
          { path: "thingId", field: "id" },
          { path: "size", field: "size" },
        ],
      }),
    ],
  });
  const { generated, failed } = await clients([file(a)], fixtureSdk);
  expect(failed).toEqual(new Map());
  const source = generated
    .get("blueprints/aws/fixture/index.ts")!
    .replace(/\s+/g, " ");
  expect(source).toContain(
    "type CreateThingInput = { kind?: string; size?: number };",
  );
  expect(source).toContain(
    "(input) => new CreateThingCommand({ size: undefined, ...input }),",
  );
  // Calls that require the field pass input directly without an undefined
  // default.
  expect(source).toContain("(input) => new UpdateThingCommand(input),");
});

test("a REST call's body or query member is required when the field's required names the call, or when an unmapped name has required", async () => {
  const source = await putSource({
    sends: [
      ...getThing().sends,
      { path: "size", field: "size" },
      { path: "mode", type: "string", in: "query", required: true },
    ],
  });
  expect(source).toContain(
    "type PutThingInput = { account_id: string; id: string; size?: number; mode: string; };",
  );
  const a = fixture("cloudflare/fixture/a", {
    fields: [
      ...fields().slice(0, 2),
      field("size", { type: "integer", requiredBy: [{ call: PUT }] }),
    ],
    calls: [
      call(PUT, {
        clientFunction: "putThing",
        sends: [...getThing().sends, { path: "size", field: "size" }],
      }),
    ],
  });
  const { generated } = await clients([file(a)]);
  expect(generated.get(SERVICE)!.replace(/\s+/g, " ")).toContain(
    "type PutThingInput = { account_id: string; id: string; size: number };",
  );
});

test("a field's requiredBy may name a call that sends the field, a field that it is inside or a field inside it, and no other call", () => {
  const a = fixture("cloudflare/fixture/a", {
    fields: [
      field("account_id", { requiredBy: [{ call: GET }] }),
      field("id", { requiredBy: [{ call: PUT }] }),
      field("size", { type: "integer", requiredBy: [{ call: GET }] }),
      field("spec", {
        type: "object",
        fields: [field("colour", { requiredBy: [{ call: PUT }] })],
      }),
      field("shape", {
        type: "object",
        requiredBy: [{ call: PUT }],
        fields: [field("sides", { type: "integer" })],
      }),
    ],
    calls: [
      getThing(),
      call(PUT, {
        clientFunction: "putThing",
        sends: [
          ...getThing().sends,
          { path: "spec", field: "spec" },
          { path: "shape.sides", field: "shape.sides" },
        ],
      }),
    ],
  });
  const subject = toSubject(file(a));
  expect(requiredCallsSend(subject, [subject])).toEqual([
    `field size.requiredBy[0].call names ${GET}, and its sends don't map the field`,
  ]);
});

test("an object that a call sends a field inside is required when the object's required names the call", async () => {
  const a = fixture("cloudflare/fixture/a", {
    fields: [
      ...fields().slice(0, 2),
      field("shape", {
        type: "object",
        requiredBy: [{ call: PUT }],
        fields: [field("sides", { type: "integer" })],
      }),
    ],
    calls: [
      call(PUT, {
        clientFunction: "putThing",
        sends: [
          ...getThing().sends,
          { path: "shape.sides", field: "shape.sides" },
        ],
      }),
    ],
  });
  const { generated, failed } = await clients([file(a)]);
  expect(failed).toEqual(new Map());
  expect(generated.get(SERVICE)!.replace(/\s+/g, " ")).toContain(
    "type PutThingInput = { account_id: string; id: string; shape: { sides?: number }; };",
  );
});

test("required on a path in a call's returns is refused", () => {
  const a = fixture("cloudflare/fixture/a", {
    calls: [
      getThing({
        returns: [
          { path: "result.size", field: "size" },
          { path: "result.note", type: "string", required: true },
        ],
      }),
    ],
  });
  const subject = toSubject(file(a));
  expect(requiredIsInSends(subject, [subject])).toEqual([
    `call ${GET} returns result.note with required, which only a path in sends has`,
  ]);
});

test("an AWS call's unmapped list of objects has the members that its sends give, and stays optional when a member is required", async () => {
  const a = awsFixture("aws/fixture/a", {
    calls: [
      call("DescribeThings", {
        sends: [
          // A member before its list sets nothing about the list.
          { path: "filters[].key", type: "string", required: true },
          { path: "filters", type: "list<object>" },
          { path: "filters[].values", type: "list<string>" },
          { path: "owner", type: "object", required: true },
          { path: "owner.id", type: "string" },
        ],
        returns: [{ path: "things[].size", field: "size" }],
      }),
    ],
  });
  const { generated, failed } = await clients([file(a)], fixtureSdk);
  expect(failed).toEqual(new Map());
  expect(
    generated.get("blueprints/aws/fixture/index.ts")!.replace(/\s+/g, " "),
  ).toContain(
    "type DescribeThingsInput = { filters?: Array<{ key: string; values?: Array<string> }>; owner: { id?: string }; };",
  );
});

test("a request's list stays optional when its entry is required, and is required only when the list's own required names the call", async () => {
  const entry = () => [
    field("name", {
      requiredBy: [
        { call: "AddLayers" },
        { call: "AddTags" },
        { call: "AddOwners" },
      ],
    }),
  ];
  const a = awsFixture("aws/fixture/a", {
    fields: [
      field("id"),
      // Each entry is sent as the field inside it, as Lambda's `Layers[]`
      // sends `Layers[].Arn`.
      field("layers", { type: "list<object>", fields: entry() }),
      field("tags", { type: "list<object>", fields: entry() }),
      field("owners", {
        type: "list<object>",
        requiredBy: [{ call: "AddOwners" }],
        fields: entry(),
      }),
    ],
    calls: [
      call("AddLayers", {
        sends: [{ path: "layers[]", field: "layers[].name" }],
      }),
      call("AddTags", {
        sends: [{ path: "tags[].name", field: "tags[].name" }],
      }),
      call("AddOwners", {
        sends: [{ path: "owners[]", field: "owners[].name" }],
      }),
    ],
  });
  expect(check(a, [a])).toEqual([]);
  const { generated, failed } = await clients([file(a)], fixtureSdk);
  expect(failed).toEqual(new Map());
  const source = generated
    .get("blueprints/aws/fixture/index.ts")!
    .replace(/\s+/g, " ");
  expect(source).toContain("type AddLayersInput = { layers?: Array<string> };");
  expect(source).toContain(
    "type AddTagsInput = { tags?: Array<{ name: string }> };",
  );
  expect(source).toContain("type AddOwnersInput = { owners: Array<string> };");
});

test("a REST call's unmapped object in the body or a response has the members that other names give", async () => {
  const source = await putSource({
    sends: [
      ...getThing().sends,
      { path: "rules", type: "list<object>", required: true },
      { path: "rules[].id", type: "string" },
    ],
  });
  expect(source).toContain(
    "type PutThingInput = { account_id: string; id: string; rules: Array<{ id?: string }>; };",
  );
  expect(source).toContain("body: { rules: input.rules },");
  const a = fixture("cloudflare/fixture/a", {
    calls: [
      getThing({
        returns: [
          { path: "result.size", field: "size" },
          { path: "result.notes", type: "list<object>" },
          { path: "result.notes[].code", type: "integer" },
          {
            path: "result.notes[].pointer",
            type: "string",
            omittedFromResponseWhen: "x",
          },
          { path: "result_info", type: "object", omittedFromResponseWhen: "x" },
          { path: "result_info.count", type: "integer" },
        ],
      }),
    ],
  });
  const { generated, failed } = await clients([file(a)]);
  expect(failed).toEqual(new Map());
  // An answer with `result_info` gives the method `{ result, result_info }`.
  expect(generated.get(SERVICE)!.replace(/\s+/g, " ")).toContain(
    "notes: Array<{ code: number; pointer?: string }> }; result_info?: { count: number };",
  );
});

test("a name inside an unmapped name is refused unless the name's value is an object or a list of objects that the path steps into with []", () => {
  const a = awsFixture("aws/fixture/a", {
    calls: [
      call("DescribeThings", {
        sends: [
          { path: "ids[0]", field: "id" },
          { path: "filters", type: "list<object>" },
          { path: "filters[].key", type: "string" },
          { path: "filters[0].value", type: "string" },
          { path: "filters.name", type: "string" },
          { path: "note", type: "string" },
          { path: "note.text", type: "string" },
        ],
        returns: [
          { path: "things[].size", field: "size" },
          { path: "page", type: "object" },
          { path: "page.token", type: "string" },
        ],
      }),
    ],
  });
  const subject = toSubject(file(a));
  expect(unmappedMembersFit(subject, [subject])).toEqual([
    "call DescribeThings sends filters[0].value inside filters, a list<object>. Its members' paths start with filters[].",
    "call DescribeThings sends filters.name inside filters, a list<object>. Its members' paths start with filters[].",
    "call DescribeThings sends note.text inside note, whose type string has no members. Give note the type object or list<object>.",
  ]);
});

const AWS_SERVICE = "blueprints/aws/fixture/index.ts";

test("AWS documents accept nested JSON in resource fields and unmapped request members", async () => {
  const subject = awsFixture("aws/fixture/a", {
    fields: [field("id"), field("metadata", { type: "map<string, json>" })],
    calls: [
      call("Query", {
        sends: [{ path: "filter", type: "json" }],
        returns: [{ path: "metadata", field: "metadata" }],
      }),
    ],
  });
  const { generated, failed } = await clients([file(subject)], fixtureSdk);
  expect(failed).toEqual(new Map());
  for (const path of [AWS_SERVICE, "blueprints/aws/fixture/a.ts"]) {
    const source = generated.get(path)!;
    expect(source).toContain("export type AwsDocument =");
    expect(source).toContain("metadata?: Record<string, AwsDocument>");
  }
  const service = await clients(
    [
      file({
        ...subject,
        fields: [field("id")],
        calls: [call("Query", { sends: [{ path: "filter", type: "json" }] })],
      }),
    ],
    fixtureSdk,
  );
  expect(service.generated.get(AWS_SERVICE)).toContain("filter?: AwsDocument");
  expect(service.generated.get(AWS_SERVICE)).toContain(
    "export type AwsDocument =",
  );
  expect(service.generated.get("blueprints/aws/fixture/a.ts")).not.toContain(
    "AwsDocument",
  );
});

// Returns validation errors from `pok check` and client generation for
// DescribeThings.
async function describeThings(parts: Partial<Call>, fields?: Field[]) {
  const a = awsFixture("aws/fixture/a", {
    ...(fields && { fields }),
    calls: [
      call("DescribeThings", {
        sends: [],
        returns: [{ path: "things[].size", field: "size" }],
        ...parts,
      }),
    ],
  });
  const subject = toSubject(file(a));
  const { failed } = await clients([file(a)], fixtureSdk);
  return {
    checked: unmappedMembersFit(subject, [subject]),
    failed: failed.get(AWS_SERVICE),
  };
}

test("a member in a request is refused unless its container is listed", async () => {
  const { checked, failed } = await describeThings({
    sends: [
      { path: "filters[].key", type: "string", required: true },
      { path: "owner", type: "object" },
      { path: "owner.name.first", type: "string" },
    ],
  });
  expect(checked).toEqual([
    "call DescribeThings sends filters[].key, a member of filters, which sends doesn't list. List filters with the type list<object>.",
    "call DescribeThings sends owner.name.first, a member of owner.name, which sends doesn't list. List owner.name with the type object.",
  ]);
  expect(failed).toBe(checked[0]!.replace(/^call /, ""));
});

test("an unmapped object given twice fails to generate", async () => {
  for (const order of [
    ["filters", "filters[].key", "filters"],
    ["filters[].key", "filters", "filters"],
  ]) {
    const { checked, failed } = await describeThings({
      sends: order.map((path) =>
        path === "filters"
          ? { path, type: "list<object>" }
          : { path, type: "string" },
      ),
    });
    expect(checked).toEqual([]);
    expect(failed).toBe("filters is given twice");
  }
});

// Generates DescribeThings and extracts its collapsed input and output type
// definitions.
async function describeThingsTypes(parts: Partial<Call>, fields?: Field[]) {
  const { checked, failed } = await describeThings(parts, fields);
  expect(checked).toEqual([]);
  expect(failed).toBeUndefined();
  const a = awsFixture("aws/fixture/a", {
    ...(fields && { fields }),
    calls: [call("DescribeThings", { sends: [], returns: [], ...parts })],
  });
  const { generated } = await clients([file(a)], fixtureSdk);
  const source = generated.get(AWS_SERVICE)!.replace(/\s+/g, " ");
  return {
    input: /type DescribeThingsInput = (\{.*?\});/.exec(source)?.[1],
    output: /type DescribeThingsOutput = (\{.*?\});/.exec(source)?.[1],
  };
}

test("a request's unmapped object may have members that map fields, and its required says whether the request can leave it out", async () => {
  const container = { path: "spec", type: "object", required: true as const };
  const member = { path: "spec.size", field: "size" };
  for (const sends of [
    [container, member],
    [member, container],
  ]) {
    const { input } = await describeThingsTypes({ sends });
    expect(input).toBe("{ spec: { size?: number } }");
  }
  // Without an explicit container entry, the object is optional when all
  // members are optional.
  const { input } = await describeThingsTypes({ sends: [member] });
  expect(input).toBe("{ spec?: { size?: number } }");
});

test("a response's unmapped list of a scalar has one member, its entries, which may map a field, and its omittedFromResponseWhen says whether the answer can leave it out", async () => {
  const container = {
    path: "sizes",
    type: "list<integer>",
    omittedFromResponseWhen: "No thing matches.",
  };
  const member = { path: "sizes[]", field: "size" };
  // Output-only fields are always present in read responses.
  const fields = [
    field("id"),
    field("size", { type: "integer", role: "output" }),
  ];
  for (const returns of [
    [container, member],
    [member, container],
  ]) {
    const { output } = await describeThingsTypes({ returns }, fields);
    expect(output).toBe("{ sizes?: Array<number> }");
  }
  // Without an explicit container entry, the list inherits its element's
  // optionality.
  const { output } = await describeThingsTypes({ returns: [member] }, fields);
  expect(output).toBe("{ sizes: Array<number> }");
});

test("a response's unmapped object may hold names that map fields when its omittedFromResponseWhen says the answer can leave it out, which makes it optional", async () => {
  const envelope = {
    path: "image",
    type: "object",
    omittedFromResponseWhen: "The thing has no image.",
  };
  const member = { path: "image.size", field: "size" };
  const error = {
    path: "image.error",
    type: "string",
    omittedFromResponseWhen: "The image has no error.",
  };
  const fields = [
    field("id"),
    field("size", { type: "integer", role: "output" }),
  ];
  for (const returns of [
    [envelope, member, error],
    [member, error, envelope],
  ]) {
    const { output } = await describeThingsTypes({ returns }, fields);
    expect(output).toBe("{ image?: { size: number; error?: string } }");
  }
});

test("a response can set an object with mapped members to null", async () => {
  const envelope = {
    path: "image",
    type: "object",
    nullWhen: "The thing has no image.",
  };
  const member = { path: "image.size", field: "size" };
  const fields = [
    field("id"),
    field("size", { type: "integer", role: "output" }),
  ];
  for (const returns of [
    [envelope, member],
    [member, envelope],
  ]) {
    const { output } = await describeThingsTypes({ returns }, fields);
    expect(output).toBe("{ image: { size: number } | null }");
  }
});

test("a response refuses a redundant unmapped object around a mapped member", async () => {
  const { checked, failed } = await describeThings({
    returns: [
      { path: "image", type: "object" },
      { path: "image.size", field: "size" },
    ],
  });
  expect(checked).toEqual([
    "call DescribeThings returns image.size, which maps a field, inside image, an unmapped object without omittedFromResponseWhen or nullWhen. Omit the object declaration when the answer always includes the object.",
  ]);
  expect(failed).toBe(checked[0]!.replace(/^call /, ""));
});

test("an unmapped list of a scalar is refused with a member other than its entries", async () => {
  const { checked, failed } = await describeThings({
    returns: [
      { path: "sizes", type: "list<integer>" },
      { path: "sizes[]", field: "size" },
      { path: "sizes[].unit", type: "string" },
    ],
  });
  expect(checked).toEqual([
    "call DescribeThings returns sizes[] inside sizes, a list<integer>. Its only member is sizes[].",
    "call DescribeThings returns sizes[].unit inside sizes[], which maps a field. Only an unmapped object or list<object> has members.",
  ]);
  expect(failed).toBe(checked[0]!.replace(/^call /, ""));
});

test("a request's unmapped object without required is refused when a field mapped inside it is required by the call", () => {
  const a = awsFixture("aws/fixture/a", {
    fields: [
      field("id"),
      field("size", {
        type: "integer",
        requiredBy: [{ call: "DescribeThings" }],
      }),
    ],
    calls: [
      call("DescribeThings", {
        sends: [
          { path: "spec", type: "object" },
          { path: "spec.size", field: "size" },
          { path: "page", type: "object", required: true },
          { path: "page.size", field: "size" },
          // Without the list, no entry lacks a size.
          { path: "list", type: "list<object>" },
          { path: "list[].size", field: "size" },
        ],
        returns: [{ path: "things[].size", field: "size" }],
      }),
    ],
  });
  const subject = toSubject(file(a));
  expect(containerAgreesWithMembers(subject, [subject])).toEqual([
    "call DescribeThings sends spec without required, but its member spec.size maps size, whose requiredBy names the call. Give spec required: true.",
  ]);
});

test("a name inside a name that maps a field is refused", async () => {
  const { checked, failed } = await describeThings({
    returns: [
      { path: "thing", field: "id" },
      { path: "thing.note", type: "string" },
    ],
  });
  expect(checked).toEqual([
    "call DescribeThings returns thing.note inside thing, which maps a field. Only an unmapped object or list<object> has members.",
  ]);
  expect(failed).toBe(checked[0]!.replace(/^call /, ""));
});

// Fixture fields with nested output-only properties (`rules[].id` and
// `rules[].groups[].name`).
const ruleFields = () => {
  const read: Partial<Field> = { returnedBy: ["DescribeThings"] };
  return [
    field("id"),
    field("size", { type: "integer" }),
    field("rules", {
      type: "list<object>",
      fields: [
        field("id", { role: "output", ...read }),
        field("effect", read),
        field("groups", {
          type: "list<object>",
          ...read,
          fields: [
            field("id", read),
            field("name", { role: "output", ...read }),
          ],
        }),
      ],
    }),
  ];
};

test("a request leaves out the fields inside a sent field that only the provider sets, and a response keeps them", async () => {
  const { input, output } = await describeThingsTypes(
    {
      sends: [{ path: "rules", field: "rules" }],
      returns: [{ path: "rules", field: "rules" }],
    },
    ruleFields(),
  );
  expect(input).toBe(
    "{ rules?: Array<{ effect?: string; groups?: Array<{ id?: string }> }>; }",
  );
  expect(output).toBe(
    "{ rules?: Array<{ id: string; effect?: string; groups?: Array<{ id?: string; name: string }>; }>; }",
  );
});

test("a request offers a field inside a sent field that only the provider sets when the call's sends name it, before or after the outer field", async () => {
  const rules = { path: "rules", field: "rules" };
  const id = { path: "rules[].id", field: "rules[].id" };
  const name = {
    path: "rules[].groups[].name",
    field: "rules[].groups[].name",
  };
  for (const sends of [
    [rules, id, name],
    [name, id, rules],
  ]) {
    const { input } = await describeThingsTypes({ sends }, ruleFields());
    expect(input).toBe(
      "{ rules?: Array<{ id?: string; effect?: string; groups?: Array<{ id?: string; name?: string }>; }>; }",
    );
  }
});

test("a name in a request inside a name that maps a field may map the field at the same place inside it, in the same part of the request", () => {
  const a = fixture("cloudflare/fixture/a", {
    fields: ruleFields(),
    calls: [
      call(PUT, {
        clientFunction: "putThing",
        sends: [
          { path: "rules", field: "rules" },
          { path: "rules[].id", field: "rules[].id" },
          { path: "rules[].effect", field: "size" },
          { path: "rules[].groups", field: "rules[].groups", in: "query" },
          { path: "rules[].note", type: "string" },
        ],
      }),
    ],
  });
  const subject = toSubject(file(a));
  expect(unmappedMembersFit(subject, [subject])).toEqual([
    `call ${PUT} sends rules[].effect inside rules, which maps a field. Only an unmapped object or list<object> has members.`,
    `call ${PUT} sends rules[].groups inside rules, which maps a field. Only an unmapped object or list<object> has members.`,
    `call ${PUT} sends rules[].note inside rules, which maps a field. Only an unmapped object or list<object> has members.`,
  ]);
});
