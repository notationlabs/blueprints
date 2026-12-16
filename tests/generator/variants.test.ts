import { expect, test } from "vitest";
import type { Call, Field } from "../../schema/index.d.ts";
import {
  conditionValuesAreValues,
  discriminantsAreRequired,
  preservesVariantsOnReadHasVariants,
  requiredWhenIsAccepted,
} from "../../cli/lib/checks/conditions.ts";
import { toSubject } from "../../cli/lib/checks/subject.ts";
import {
  sdkRequestOf,
  responseOf,
  valueTypes,
} from "../../cli/lib/writers/client-types.ts";
import { clients } from "../../cli/lib/writers/clients.ts";
import { blueprint, call, field, file } from "./fixtures.ts";

const GET = "GET /things/{id}";
const POST = "POST /things";
const PUT = "PUT /things/{id}/source";

// Modeled on a Worker version's bindings: `type` is the discriminant, which
// POST requires and PUT doesn't, and the conditions of the other fields test
// it, except `key_jwk`'s, which tests `format`.
const BINDINGS = "bindings[].type";
const bindings = (type: Partial<Field> = {}) =>
  field("bindings", {
    type: "list<object>",
    fields: [
      field("type", {
        type: "enum",
        values: [
          "ai",
          "assets",
          "kv_namespace",
          "durable_object_namespace",
          "secret_key",
          "default",
        ],
        readOnlyValues: { values: ["default"] },
        requiredBy: [{ call: POST }],
        ...type,
      }),
      field("name", { requiredBy: [{ call: POST }] }),
      field("namespace_id", {
        acceptedWhen: {
          field: BINDINGS,
          is: ["kv_namespace", "durable_object_namespace"],
        },
        requiredWhen: { field: BINDINGS, is: ["kv_namespace"] },
      }),
      field("class_name", {
        acceptedWhen: { field: BINDINGS, is: ["durable_object_namespace"] },
      }),
      field("format", {
        type: "enum",
        values: ["raw", "jwk"],
        acceptedWhen: { field: BINDINGS, is: ["secret_key"] },
        requiredWhen: { field: BINDINGS, is: ["secret_key"] },
      }),
      field("key_jwk", {
        acceptedWhen: { field: BINDINGS, is: ["secret_key"] },
        requiredWhen: { field: "bindings[].format", is: ["jwk"] },
      }),
    ],
  });

// Modeled on R2's Sippy source, whose members a PUT sends one by one.
const SOURCE = "source.provider";
const source = field("source", {
  type: "object",
  fields: [
    field("provider", {
      type: "enum",
      values: ["aws", "gcs"],
      requiredBy: [{ call: PUT }],
    }),
    field("region", { requiredWhen: { field: SOURCE, is: ["aws"] } }),
    field("clientEmail", { requiredWhen: { field: SOURCE, not: ["aws"] } }),
  ],
});

// `field` and the fields inside it, which POST sets and GET reads.
const read = (f: Field): Field => ({
  ...f,
  setOnCreateBy: [POST],
  returnedBy: [GET],
  fields: f.fields?.map(read),
});

const thing = (fields: Field[], calls?: Call[]) =>
  blueprint("cloudflare/fixture/thing", {
    fields: [field("id"), ...fields.map(read)],
    calls: calls ?? [
      call(POST, {
        clientFunction: "createThing",
        sends: [{ path: "bindings", field: "bindings" }],
      }),
      call(GET, {
        clientFunction: "getThing",
        sends: [{ path: "id", field: "id", in: "path" }],
        returns: [{ path: "result.bindings", field: "bindings" }],
      }),
      call(PUT, {
        clientFunction: "putSource",
        sends: [
          { path: "id", field: "id", in: "path" },
          { path: "bindings", field: "bindings" },
          ...source.fields!.map((f) => ({
            path: `source.${f.name}`,
            field: `source.${f.name}`,
          })),
        ],
      }),
    ],
  });

// The client, with whitespace collapsed.
async function generate(fields: Field[]) {
  const { generated, failed } = await clients([file(thing(fields))]);
  expect(failed).toEqual(new Map());
  const client = generated.get("blueprints/cloudflare/fixture.ts")!;
  return client.replace(/\s+/g, " ");
}

test("a request that requires the discriminant has a variant for each set of values with the same fields", async () => {
  const client = await generate([bindings(), source]);
  expect(client).toContain(
    [
      "type CreateThingInput = { bindings?: Array<",
      '| { type: "ai" | "assets"; name: string }',
      '| { type: "kv_namespace"; name: string; namespace_id: string }',
      '| { type: "durable_object_namespace"; name: string; namespace_id?: string; class_name?: string; }',
      '| { type: "secret_key"; name: string; format: thing.ThingBindingsFormat; key_jwk?: string; }',
      ">; };",
    ].join(" "),
  );
});

test("a request whose members map the object's fields one by one has variants too", async () => {
  const client = await generate([bindings(), source]);
  expect(client).toContain(
    'source: | { provider: "aws"; region: string; clientEmail?: string } | { provider: "gcs"; region?: string; clientEmail: string }; };',
  );
});

test("a request that doesn't require the discriminant, a response, and the resource keep one type", async () => {
  const client = await generate([bindings(), source]);
  expect(client).toContain(
    'bindings?: Array<{ type?: Exclude<thing.ThingBindingsType, "default">; name?: string; namespace_id?: string; class_name?: string; format?: thing.ThingBindingsFormat; key_jwk?: string; }>; source:',
  );
  expect(client).toContain(
    "type GetThingOutput = { bindings?: Array<{ type: thing.ThingBindingsType; name: string; namespace_id?: string; class_name?: string; format?: thing.ThingBindingsFormat; key_jwk?: string; }>; };",
  );
  const { generated } = await clients([file(thing([bindings(), source]))]);
  expect(
    generated
      .get("blueprints/cloudflare/fixture/thing.ts")!
      .replace(/\s+/g, " "),
  ).toContain(
    "type?: ThingBindingsType; name?: string; namespace_id?: string;",
  );
});

const checked = (fields: Field[], check = conditionValuesAreValues) => {
  const subject = toSubject(file(thing(fields)));
  return check(subject, [subject]);
};

test("a condition's values that aren't values of the field that it tests are refused", () => {
  expect(checked([bindings(), source])).toEqual([]);
  const region = field("region", {
    requiredWhen: { field: SOURCE, is: ["aws", "azure"] },
  });
  const email = field("clientEmail", {
    acceptedWhen: { field: SOURCE, not: ["r2"] },
  });
  expect(
    checked([{ ...source, fields: [source.fields![0]!, region, email] }]),
  ).toEqual([
    "field source.region.requiredWhen names values that aren't in the values of source.provider: azure",
    "field source.clientEmail.acceptedWhen names values that aren't in the values of source.provider: r2",
  ]);
});

test("a requiredWhen that matches values that its acceptedWhen doesn't is refused", () => {
  expect(checked([bindings()], requiredWhenIsAccepted)).toEqual([]);
  const region = field("region", {
    acceptedWhen: { field: SOURCE, is: ["aws"] },
    requiredWhen: { field: SOURCE, not: ["aws"] },
  });
  expect(
    checked(
      [{ ...source, fields: [source.fields![0]!, region] }],
      requiredWhenIsAccepted,
    ),
  ).toEqual([
    "field source.region.requiredWhen matches values of source.provider that its acceptedWhen doesn't: gcs",
  ]);
});

test("a call that sends an object without requiring its discriminant is warned about", () => {
  expect(checked([bindings(), source], discriminantsAreRequired)).toEqual([
    `call ${PUT} sends bindings and doesn't require its discriminant bindings[].type, so the client types the object as one type, without variants`,
  ]);
});

test("a call that leaves out a discriminant with a default isn't warned about", () => {
  const defaulted = bindings({ readWhenNeverSet: { value: "ai" } });
  expect(checked([defaulted], discriminantsAreRequired)).toEqual([]);
});

test("omitting a create-only discriminant selects just its default variant and reads include the discriminant", () => {
  const setting = field("encryption", {
    type: "object",
    fields: [
      field("kind", {
        type: "enum",
        values: ["managed", "customer"],
        createOnly: true,
        setOnCreateBy: ["Create"],
        returnedBy: ["Get"],
        readWhenNeverSet: { value: "managed" },
        preservesVariantsOnRead: {},
      }),
      field("key", {
        acceptedWhen: { field: "encryption.kind", is: ["customer"] },
        requiredWhen: { field: "encryption.kind", is: ["customer"] },
        returnedBy: ["Get"],
      }),
    ],
  });
  const mapping = { path: "encryption", field: "encryption" };
  const create = call("Create", { sends: [mapping] });
  const get = call("Get", { returns: [mapping] });
  const resource = blueprint("aws/fixture/index", {
    fields: [field("id"), setting],
    calls: [create, get],
  });
  const subject = toSubject(file(resource));
  expect(preservesVariantsOnReadHasVariants(subject, [subject])).toEqual([]);
  const types = valueTypes(resource);
  expect(sdkRequestOf(resource, create, types)).toBe(
    '{ encryption?: { kind?: "managed"; key?: never; } | { kind: "customer"; key: string; }; }',
  );
  expect(responseOf(resource, get, types)).toBe(
    '{ encryption: { kind: "managed"; } | { kind: "customer"; key: string; }; }',
  );
  const separate = call("Create", {
    sends: [
      { path: "encryption.kind", field: "encryption.kind" },
      { path: "encryption.key", field: "encryption.key" },
    ],
  });
  expect(sdkRequestOf(resource, separate, types)).toBe(
    sdkRequestOf(resource, create, types),
  );
  const update = call("Update", { sends: [mapping] });
  expect(sdkRequestOf(resource, update, types)).not.toContain("never");
});

test("a response whose discriminant has preservesVariantsOnRead has the variants, with each of its values, and the resource keeps one type", async () => {
  const fields = [bindings({ preservesVariantsOnRead: {} }), source];
  const client = await generate(fields);
  expect(client).toContain(
    [
      "type GetThingOutput = { bindings?: Array<",
      '| { type: "ai" | "assets" | "default"; name: string }',
      '| { type: "kv_namespace"; name: string; namespace_id: string }',
      '| { type: "durable_object_namespace"; name: string; namespace_id?: string; class_name?: string; }',
      '| { type: "secret_key"; name: string; format: thing.ThingBindingsFormat; key_jwk?: string; }',
      ">; };",
    ].join(" "),
  );
  const { generated } = await clients([file(thing(fields))]);
  expect(
    generated
      .get("blueprints/cloudflare/fixture/thing.ts")!
      .replace(/\s+/g, " "),
  ).toContain(
    "type?: ThingBindingsType; name?: string; namespace_id?: string;",
  );
});

test("preservesVariantsOnRead on a field that isn't a discriminant, or that no call requires, is refused", () => {
  expect(
    checked(
      [bindings({ preservesVariantsOnRead: {} })],
      preservesVariantsOnReadHasVariants,
    ),
  ).toEqual([]);
  const [provider, ...rest] = source.fields!;
  const unrequired = {
    ...provider!,
    requiredBy: undefined,
    preservesVariantsOnRead: {},
  };
  const region = { ...rest[0]!, preservesVariantsOnRead: {} };
  expect(
    checked(
      [{ ...source, fields: [unrequired, region, ...rest.slice(1)] }],
      preservesVariantsOnReadHasVariants,
    ),
  ).toEqual([
    "field source.provider has preservesVariantsOnRead, and no call requires it, so no request's type has the variants",
    "field source.region has preservesVariantsOnRead, and isn't a discriminant that its object's fields' requiredWhen or acceptedWhen test",
  ]);
});
