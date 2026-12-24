import { expect, test } from "vitest";
import type {
  AnswerMapping,
  AnswerUnmapped,
  Blueprint,
  Call,
  Mapping,
  Unmapped,
} from "../../schema/index.d.ts";
import {
  callNamesFit,
  unmappedMembersFit,
} from "../../cli/lib/checks/functions.ts";
import { toSubject } from "../../cli/lib/checks/subject.ts";
import { clients } from "../../cli/lib/writers/clients.ts";
import { blueprint, call, field, file } from "./fixtures.ts";

// Fixture for a key-value store modeled after Workers KV (keyed by account,
// namespace, and key).
const VALUE = "/accounts/{account_id}/ns/{namespace_id}/values/{key_name}";
const BULK = "/accounts/{account_id}/ns/{namespace_id}/bulk";
const SERVICE = "blueprints/cloudflare/fixture.ts";

const path = (name: string): Mapping => ({
  path: name,
  field: name,
  in: "path",
});
const keyPath = [path("account_id"), path("namespace_id"), path("key_name")];
const nsPath = [path("account_id"), path("namespace_id")];

const store = (calls: Call[], parts: Partial<Blueprint> = {}) =>
  blueprint("cloudflare/fixture/value", {
    name: "Value",
    identity: { fields: ["account_id", "namespace_id", "key_name"], notes: [] },
    fields: [
      field("account_id"),
      field("namespace_id"),
      field("key_name"),
      field("value", { type: "binary" }),
      field("note"),
      field("expiration", {
        type: "integer",
        readWhenNeverSet: { omitted: true },
      }),
      field("tags", { type: "list<string>" }),
    ],
    calls,
    ...parts,
  });

// Runs both `pok check` rules and client generation to collect validation
// errors.
async function problems(calls: Call[], parts: Partial<Blueprint> = {}) {
  const b = store(calls, parts);
  const subject = toSubject(file(b));
  const { failed } = await clients([file(b)]);
  return {
    checked: [
      ...unmappedMembersFit(subject, [subject]),
      ...callNamesFit(subject, [subject]),
    ],
    failed: failed.get(SERVICE),
  };
}

// Generates the Cloudflare client source with whitespace collapsed for
// assertion matching.
async function source(calls: Call[], parts: Partial<Blueprint> = {}) {
  const b = store(calls, parts);
  const subject = toSubject(file(b));
  expect(callNamesFit(subject, [subject])).toEqual([]);
  const { generated, failed } = await clients([file(b)]);
  expect(failed).toEqual(new Map());
  return generated.get(SERVICE)!.replace(/\s+/g, " ");
}

const put = (sends: (Mapping | Unmapped)[], returns: Call["returns"] = []) =>
  call(`PUT ${VALUE}`, { clientFunction: "putValue", sends, returns });
const get = (returns: (AnswerMapping | AnswerUnmapped)[]) =>
  call(`GET ${VALUE}`, { clientFunction: "getValue", sends: keyPath, returns });

test("a binary $ in a request is the input's body, sent as raw bytes", async () => {
  const client = await source([
    put([
      ...keyPath,
      { path: "$", field: "value" },
      { path: "ttl", type: "integer", in: "query" },
    ]),
  ]);
  expect(client).toContain(
    "type PutValueInput = { account_id: string; namespace_id: string; key_name: string; body: Uint8Array; ttl?: number; };",
  );
  expect(client).toContain("query: { ttl: input.ttl }, raw: input.body, })");
});

test("$ in a request is refused beside other body names or parts, or a name called body, and is only on its own or followed by [", async () => {
  const { checked, failed } = await problems([
    put([
      ...keyPath,
      { path: "$", field: "value" },
      { path: "note", field: "note" },
      { path: "tags", field: "tags", in: "part" },
      { path: "body", type: "string", in: "query" },
      { path: "$.size", type: "integer" },
    ]),
  ]);
  const name = `PUT ${VALUE}`;
  expect(checked).toEqual([
    `call ${name} sends $.size inside $, which maps a field. Only an unmapped object or list<object> has members.`,
    `call ${name} sends $.size, whose $ isn't on its own or followed by [. $ is the whole body.`,
    `call ${name} sends note in the body beside $, the whole body. A request with $ has no other body names or parts.`,
    `call ${name} sends tags in the part beside $, the whole body. A request with $ has no other body names or parts.`,
    `call ${name} sends body in the query, the name of the input's member for $, the whole body.`,
  ]);
  expect(checked.map((c) => c.replace(/^call /, ""))).toContain(failed);
});

test("a binary $ in a response is the answer as bytes, beside the headers that it reads", async () => {
  const client = await source([
    get([
      { path: "$", field: "value" },
      { path: "expiration", field: "expiration", in: "header" },
      { path: "etag", type: "string", in: "header" },
      {
        path: "x-note",
        type: "string",
        in: "header",
        omittedFromResponseWhen: "never set",
      },
    ]),
  ]);
  expect(client).toContain(
    'type GetValueOutput = { body: Uint8Array; expiration?: number; etag: string; "x-note"?: string; };',
  );
  expect(client).toContain(
    'readonly getValue = answerMethod< GetValueInput, GetValueOutput, Errors<"getValue"> >( this, "GET /accounts/{account_id}/ns/{namespace_id}/values/{key_name}", errors.getValue, (input) => ({ path: { account_id: input.account_id, namespace_id: input.namespace_id, key_name: input.key_name, }, }), { headers: { expiration: "number", etag: "string", "x-note": "string" } }, );',
  );
  expect(client).toContain(
    'import { CloudflareClient, answerMethod } from "./client.ts";',
  );
  expect(client).toContain(
    "or `{ body, ...headers }` when the * answer is bytes, such as a stored value.",
  );
});

test("a conditional binary body can alternate with a typed JSON result", async () => {
  const bytes = {
    path: "$",
    type: "binary",
    omittedFromResponseWhen: "The step returned JSON.",
  };
  const client = await source([
    get([bytes, { path: "result.status", type: "string" }]),
  ]);
  expect(client).toContain(
    "type GetValueOutput = { body: Uint8Array } | { status: string }",
  );
  expect(client).toContain("{ headers: {}, jsonResult: true }");
  const { checked, failed } = await problems([
    get([bytes, { path: "other", type: "string" }]),
  ]);
  expect(checked).toHaveLength(1);
  expect(failed).toContain("returns other in the body beside $");
});

test("a binary $ in a response is refused beside body names, a header without it or of a non-scalar, and a $ that isn't binary", async () => {
  const name = `GET ${VALUE}`;
  const beside = await problems([
    get([
      { path: "$", field: "value" },
      { path: "result.note", field: "note" },
      { path: "tags", field: "tags", in: "header" },
    ]),
  ]);
  expect(beside.checked).toEqual([
    `call ${name} returns result.note in the body beside $, the whole answer as bytes, which has no envelope.`,
    `call ${name} returns tags in the header, a list<string>. A header maps only a string, integer, long, number, boolean or enum.`,
  ]);
  expect(beside.checked.map((c) => c.replace(/^call /, ""))).toContain(
    beside.failed,
  );
  const alone = await problems([
    get([
      { path: "result.note", field: "note" },
      { path: "expiration", field: "expiration", in: "header" },
    ]),
    call(`DELETE ${VALUE}`, {
      clientFunction: "deleteValue",
      sends: keyPath,
      returns: [{ path: "$", type: "object" }],
    }),
  ]);
  expect(alone.checked).toEqual([
    `call ${name} returns expiration in the header without $. A header is read only beside the whole answer as bytes.`,
    `call DELETE ${VALUE} returns $, which isn't a binary $. Only the whole answer as bytes is in a response's $.`,
  ]);
});

test("a call with parts has a method, whose binary parts take a Blob too, and is refused with body names", async () => {
  const client = await source([
    put([
      ...keyPath,
      { path: "value", field: "value", in: "part" },
      { path: "metadata", type: "list<string>", in: "part" },
      { path: "ttl", type: "integer", in: "query" },
    ]),
  ]);
  expect(client).toContain(
    "type PutValueInput = { account_id: string; namespace_id: string; key_name: string; value?: Uint8Array | Blob; metadata?: Array<string>; ttl?: number; };",
  );
  expect(client).toContain(
    "query: { ttl: input.ttl }, part: { value: input.value, metadata: input.metadata },",
  );
  const { checked } = await problems([
    put([
      ...keyPath,
      { path: "value", field: "value", in: "part" },
      { path: "note", field: "note" },
    ]),
  ]);
  expect(checked).toEqual([
    `call PUT ${VALUE} sends note in the body beside parts. A multipart body has no body names.`,
  ]);
});

// Bulk write where each array element in the body represents a resource.
const bulk = (extra: (Mapping | Unmapped)[] = []) =>
  call(`PUT ${BULK}`, {
    clientFunction: "putValues",
    sends: [
      ...nsPath,
      { path: "$[].key", field: "key_name" },
      { path: "$[].value", field: "value" },
      { path: "$[].note", field: "note" },
      { path: "$[].base64", type: "boolean", const: true },
      ...extra,
    ],
    returns: [{ path: "result.count", type: "integer" }],
  });

test("[] on a mapped field makes each entry of the list one resource, whose required fields are required in each entry, and each entry has its consts", async () => {
  const required = (name: string) => ({
    requiredBy: [{ call: `PUT ${BULK}` }] as [{ call: string }],
    ...(name === "value" ? { type: "binary" } : {}),
  });
  const client = await source([bulk()], {
    fields: [
      field("account_id", required("account_id")),
      field("namespace_id", required("namespace_id")),
      field("key_name", required("key_name")),
      field("value", required("value")),
      field("note"),
    ],
  });
  expect(client).toContain(
    "type PutValuesInput = { account_id: string; namespace_id: string; body: Array<{ key: string; value: Uint8Array; note?: string }>; };",
  );
  expect(client).toContain(
    "body: input.body?.map((entry) => ({ ...entry, base64: true })),",
  );
});

test("the whole body is required when each member of its entries is optional", async () => {
  const client = await source([bulk()]);
  expect(client).toContain(
    "body: Array<{ key?: string; value?: Uint8Array; note?: string }>;",
  );
});

test("a mapped $[] is a body that is a list of the field, and a mapped entry of an unmapped list sends a list of the field beside consts", async () => {
  const client = await source([
    call(`POST ${BULK}/delete`, {
      clientFunction: "deleteValues",
      sends: [...nsPath, { path: "$[]", field: "key_name" }],
      returns: [],
    }),
    call(`POST ${BULK}/get`, {
      clientFunction: "getValues",
      sends: [
        ...nsPath,
        { path: "keys", type: "list<string>", required: true },
        { path: "keys[]", field: "key_name" },
        { path: "type", type: "enum", values: ["text", "json"], const: "text" },
        { path: "withMetadata", type: "boolean", const: true },
        { path: "x-mode", type: "string", in: "header", const: "fast" },
      ],
      returns: [
        { path: "result.values.{key_name}.note", field: "note" },
        { path: "result.values.{key_name}.value", type: "string" },
      ],
    }),
  ]);
  expect(client).toContain(
    "type DeleteValuesInput = { account_id: string; namespace_id: string; body: Array<string>; };",
  );
  expect(client).toContain("body: input.body, })");
  expect(client).toContain(
    "type GetValuesInput = { account_id: string; namespace_id: string; keys: Array<string>; };",
  );
  expect(client).toContain(
    'header: { "x-mode": "fast" }, body: { keys: input.keys, type: "text", withMetadata: true },',
  );
  expect(client).toContain(
    "type GetValuesOutput = { values: Record<string, { note?: string; value: string }>; };",
  );
});

test("a REST call's [0] sends the field as a list, as an AWS SDK call's does", async () => {
  const client = await source([
    call(`POST ${BULK}/delete`, {
      clientFunction: "deleteValues",
      sends: [...nsPath, { path: "keys[0]", field: "key_name" }],
      returns: [],
    }),
  ]);
  expect(client).toContain("keys?: Array<string>;");
  expect(client).toContain("body: { keys: input.keys },");
});

test("the names that map a field with [] share one list, which carries each key field in each entry or outside it, never both", async () => {
  const { checked } = await problems([
    bulk([
      { path: "$[].tags[]", field: "tags" },
      { path: "names[]", field: "key_name", in: "query" },
    ]),
  ]);
  expect(checked).toEqual([
    `call PUT ${BULK} sends names[], which maps a field with [] in another list than $[]. A call's names that map a field with [] share one list.`,
    `call PUT ${BULK} sends the key field key_name both in each entry of $[] and outside it. A key field is sent once for every entry or in each entry.`,
  ]);
});

test("a const is refused in a response, deeper than an entry of a list, or with a value that its type or values don't take", async () => {
  const { checked, failed } = await problems([
    bulk([
      {
        path: "mode",
        type: "enum",
        values: ["a", "b"],
        const: "c",
        in: "query",
      },
      { path: "count", type: "integer", const: 1.5, in: "query" },
      { path: "$[].opts", type: "object" },
      { path: "$[].opts.deep", type: "boolean", const: true },
    ]),
    get([
      { path: "$", field: "value" },
      { path: "etag", type: "string", in: "header", const: "x" },
    ]),
  ]);
  expect(checked).toEqual([
    `call PUT ${BULK} sends mode with const "c", which isn't a value of its type enum and values a, b.`,
    `call PUT ${BULK} sends count with const 1.5, which isn't a value of its type integer.`,
    `call PUT ${BULK} sends $[].opts.deep with const. A const is a name of the request or a member of the entries of a list, such as type or $[].base64.`,
    `call GET ${VALUE} returns etag with const, which only a name in sends has`,
  ]);
  expect(checked.map((c) => c.replace(/^call /, ""))).toContain(failed);
});

test("{field} is refused in a request, and in a response unless it names a string field that the call sends", async () => {
  const { checked } = await problems([
    call(`POST ${BULK}/get`, {
      clientFunction: "getValues",
      sends: [...nsPath, { path: "values.{key_name}", field: "value" }],
      returns: [
        { path: "result.{note}.value", type: "string" },
        { path: "result.{expiration}.value", type: "string" },
      ],
    }),
  ]);
  expect(checked).toEqual([
    `call POST ${BULK}/get sends values.{key_name}, whose {key_name} only a response has.`,
    `call POST ${BULK}/get returns result.{note}.value, whose {note} isn't a string field that the call sends.`,
    `call POST ${BULK}/get returns result.{expiration}.value, whose {expiration} isn't a string field that the call sends.`,
  ]);
});

test("$, {field} and in are refused in an AWS SDK call", async () => {
  const b = blueprint("aws/fixture/a", {
    provider: "AWS",
    service: "Fixture Things",
    fields: [field("id"), field("body", { type: "binary" })],
    calls: [
      call("PutThing", {
        sends: [
          { path: "$", field: "body" },
          { path: "id", field: "id", in: "header" },
        ],
        returns: [{ path: "things.{id}.size", type: "integer" }],
      }),
    ],
  });
  const subject = toSubject(file(b));
  expect(callNamesFit(subject, [subject])).toEqual([
    "call PutThing sends $, which only a REST call has. An AWS SDK call takes one input object.",
    "call PutThing sends id in the header, which only a REST call has. An AWS SDK call takes one input object.",
    "call PutThing returns things.{id}.size, which only a REST call has. An AWS SDK call takes one input object.",
  ]);
});

// Fields for a key-value store with arbitrary JSON metadata.
const withMetadata = {
  fields: [
    field("account_id"),
    field("namespace_id"),
    field("key_name"),
    field("value", { type: "binary" }),
    field("metadata", { type: "json" }),
  ],
};

test("a json field is unknown, and is sent as its JSON text in a part, a query or a header, and as it is in the body", async () => {
  const client = await source(
    [
      put([
        ...keyPath,
        { path: "value", field: "value", in: "part" },
        { path: "metadata", field: "metadata", in: "part" },
        { path: "filter", type: "json", in: "query" },
        { path: "x-meta", type: "json", in: "header" },
        { path: "tags", type: "list<json>", in: "part" },
      ]),
      call(`PUT ${BULK}`, {
        clientFunction: "putValues",
        sends: [
          ...nsPath,
          { path: "$[].key", field: "key_name" },
          { path: "$[].metadata", field: "metadata" },
        ],
      }),
      call(`GET ${VALUE}/metadata`, {
        clientFunction: "getMetadata",
        sends: keyPath,
        returns: [{ path: "result", field: "metadata" }],
      }),
    ],
    withMetadata,
  );
  expect(client).toContain(
    'type PutValueInput = { account_id: string; namespace_id: string; key_name: string; value?: Uint8Array | Blob; metadata?: unknown; filter?: unknown; "x-meta"?: unknown; tags?: Array<unknown>; };',
  );
  expect(client).toContain(
    'query: { filter: JSON.stringify(input.filter) }, header: { "x-meta": JSON.stringify(input["x-meta"]) }, part: { value: input.value, metadata: JSON.stringify(input.metadata), tags: input.tags, },',
  );
  expect(client).toContain(
    "body: Array<{ key?: string; metadata?: unknown }>;",
  );
  expect(client).toContain("body: input.body, })");
  expect(client).toContain("type GetMetadataOutput = unknown | undefined;");
});

test("a list or map of json is refused in the query or a header, as are a json header in a response and a json const", async () => {
  const { checked } = await problems(
    [
      put([
        ...keyPath,
        { path: "value", field: "value", in: "part" },
        { path: "filters", type: "list<json>", in: "query" },
        { path: "x-meta", type: "map<string, json>", in: "header" },
        { path: "seed", type: "json", in: "query", const: "a" },
      ]),
      get([
        { path: "$", field: "value" },
        { path: "x-metadata", field: "metadata", in: "header" },
      ]),
    ],
    withMetadata,
  );
  expect(checked).toEqual([
    `call PUT ${VALUE} sends filters in the query, a list<json>. A list or map of json is sent only in the body or a part.`,
    `call PUT ${VALUE} sends x-meta in the header, a map<string, json>. A list or map of json is sent only in the body or a part.`,
    `call PUT ${VALUE} sends seed with const "a", which isn't a value of its type json.`,
    `call GET ${VALUE} returns x-metadata in the header, a json. A header maps only a string, integer, long, number, boolean or enum.`,
  ]);
});

test("a query list with commaSeparated is named in the request's commaSeparated, and one without it isn't", async () => {
  const client = await source([
    call(`GET ${BULK}`, {
      clientFunction: "listValues",
      sends: [
        ...nsPath,
        { path: "tags", field: "tags", in: "query", commaSeparated: true },
        { path: "keys", type: "list<string>", in: "query" },
      ],
    }),
    call(`GET ${BULK}/tagged`, {
      clientFunction: "listTagged",
      sends: [...nsPath, { path: "tags", type: "list<string>", in: "query" }],
    }),
  ]);
  expect(client).toContain(
    'query: { tags: input.tags, keys: input.keys }, commaSeparated: ["tags"], })',
  );
  expect(client).toContain("query: { tags: input.tags }, }),");
});

test("commaSeparated is refused on a name that isn't a list in the query, and in a response", async () => {
  const { checked } = await problems([
    put(
      [
        ...keyPath,
        { path: "tags", field: "tags", in: "part", commaSeparated: true },
        { path: "mode", type: "string", in: "query", commaSeparated: true },
      ],
      [{ path: "result.tags", type: "list<string>", commaSeparated: true }],
    ),
  ]);
  expect(checked).toEqual([
    `call PUT ${VALUE} sends tags with commaSeparated, which isn't a list in the query. Only a list in the query is sent as one comma-separated value.`,
    `call PUT ${VALUE} sends mode with commaSeparated, which isn't a list in the query. Only a list in the query is sent as one comma-separated value.`,
    `call PUT ${VALUE} returns result.tags with commaSeparated, which only a name in the sends has.`,
  ]);
});

test("a DELETE has no body when the input leaves out every optional body property", async () => {
  const remove = (required?: true) =>
    call(`DELETE ${BULK}`, {
      clientFunction: "deleteValues",
      sends: [
        ...nsPath,
        { path: "ids", type: "list<string>", required },
        { path: "force", type: "boolean" },
      ],
    });
  expect(await source([remove()])).toContain(
    "body: input.ids === undefined && input.force === undefined ? undefined : { ids: input.ids, force: input.force },",
  );
  expect(await source([remove(true)])).toContain(
    "body: { ids: input.ids, force: input.force },",
  );
});
