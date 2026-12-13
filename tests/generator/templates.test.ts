import fs from "node:fs";
import { expect, test } from "vitest";
import type { Blueprint, Call, Template } from "../../schema/index.d.ts";
import { schemaErrors } from "../../cli/lib/checks/schema.ts";
import { templatesFit } from "../../cli/lib/checks/functions.ts";
import { toSubject } from "../../cli/lib/checks/subject.ts";
import { templateProblems } from "../../cli/lib/queries/templates.ts";
import { clients } from "../../cli/lib/writers/clients.ts";
import { blueprint, call, field, file } from "./fixtures.ts";

type Templates = [Template, ...Template[]];

const PUT = "PUT /tags";
const GET = "GET /tags";

// A call that sends `ref`, a string built by `template`.
const tagging = (
  name: string,
  template: Templates,
  parts: Record<string, unknown> = {},
): Call =>
  call(name, {
    clientFunction: name === PUT ? "putTags" : "getTags",
    sends: [
      { path: "ref", type: "string", required: true, template, ...parts },
    ],
  });

// The thing, whose fields are `id` and `size`, and the part of a thing, whose
// fields are `id` and `name`.
const thing = (calls: Call[]) =>
  blueprint("cloudflare/fixture/thing", {
    fields: [field("id"), field("size", { type: "integer" })],
    calls,
  });
const part = blueprint("cloudflare/fixture/part", {
  name: "Part",
  title: "fixture part",
  fields: [field("id"), field("name")],
});

const forms: Templates = [
  { value: "ref:{region}:{account}/things/{id}", builderFunction: "thingRef" },
  {
    value: "ref:{region}:{account}/things/{id}/parts/{name}",
    blueprintId: "cloudflare/fixture/part",
    builderFunction: "partRef",
  },
];

test("the schema takes a template on a name, with a function name", () => {
  const json = JSON.parse(
    fs.readFileSync("blueprints/aws/apigatewayv2/api.json", "utf8"),
  ) as Blueprint;
  const send = json.calls
    .find((c) => c.name === "GetTags")!
    .sends.find((s) => s.path === "ResourceArn")!;
  if ("field" in send) throw new Error("GetTags's ResourceArn maps a field");
  send.template = [
    {
      value: "arn:aws:apigateway:{region}::/apis/{ApiId}",
      builderFunction: "apiArn",
    },
  ];
  expect(schemaErrors(json)).toEqual([]);
  send.template[0]!.builderFunction = "Api-Arn";
  expect(schemaErrors(json)).toEqual([
    expect.stringMatching(/template\[0\]\.builderFunction: Invalid string/),
  ]);
});

test("a template's placeholders name a field of its resource, of a scalar type, or region or account", () => {
  const ok = thing([tagging(PUT, forms)]);
  expect(templateProblems(ok, ok.calls[0]!, [ok, part])).toEqual([]);

  const bad = thing([
    tagging(PUT, [
      { value: "ref/{missing}", builderFunction: "a" },
      { value: "ref/{name}", builderFunction: "b" },
      { value: "ref/{id}/{size}", builderFunction: "c" },
      { value: "ref/{id", builderFunction: "d" },
      {
        value: "ref/{id}",
        blueprintId: "cloudflare/other/x",
        builderFunction: "e",
      },
      { value: "ref/{meta}", builderFunction: "f" },
    ]),
  ]);
  bad.fields.push(field("meta", { type: "json" }));
  expect(templateProblems(bad, bad.calls[0]!, [bad, part])).toEqual([
    "sends ref with the template a, whose placeholder {missing} names no top-level field of cloudflare/fixture/thing, nor region or account",
    "sends ref with the template b, whose placeholder {name} names no top-level field of cloudflare/fixture/thing, nor region or account",
    "sends ref with the template d, whose value has a brace that doesn't enclose a placeholder",
    "sends ref with the template e of cloudflare/other/x, which is no blueprint of the service",
    "sends ref with the template f, whose placeholder {meta} names a field of type json. A placeholder names a string, enum or number.",
  ]);
});

test("a template is only on a string in sends, without const", () => {
  const b = thing([
    call(PUT, {
      clientFunction: "putTags",
      sends: [
        { path: "n", type: "integer", template: [forms[0]!] },
        { path: "c", type: "string", const: "x", template: [forms[0]!] },
      ],
      returns: [{ path: "r", type: "string", template: [forms[0]!] }],
    }),
  ]);
  expect(templateProblems(b, b.calls[0]!, [b])).toEqual([
    "returns r with template, which only a path in sends has",
    "sends n with template, a integer. A template builds a string.",
    "sends c with template and const. A name with a fixed value isn't built from fields.",
  ]);
});

test("pok check refuses two forms of a service with one function name", () => {
  const b = thing([
    tagging(PUT, forms),
    tagging(GET, [{ value: "other/{id}", builderFunction: "thingRef" }]),
  ]);
  const subjects = [b, part].map((x) => toSubject(file(x)));
  expect(templatesFit(subjects[0]!, subjects)).toEqual([
    "call GET /tags sends ref with the template thingRef, which differs from the one that PUT /tags sends in cloudflare/fixture/thing. A function builds one form.",
  ]);
  const same = thing([tagging(PUT, forms), tagging(GET, forms)]);
  const both = [same, part].map((x) => toSubject(file(x)));
  expect(templatesFit(both[0]!, both)).toEqual([]);
});

test("the client exports a function for each form, which builds the value from the fields and the context", async () => {
  const b = thing([
    tagging(PUT, [
      ...forms,
      { value: "`a`\\*/${size}", builderFunction: "sizeRef" },
    ]),
    tagging(GET, forms),
  ]);
  const { generated, failed } = await clients([file(b), file(part)]);
  expect(failed).toEqual(new Map());
  const client = generated
    .get("blueprints/cloudflare/fixture.ts")!
    .replace(/\s+/g, " ");
  expect(client).toContain(
    "/** * Builds the `ref` of the Thing, * which PUT /tags and GET /tags take: * `ref:{region}:{account}/things/{id}`. */ export function thingRef(values: { region: string; account: string; id: string; }): string { return `ref:${values.region}:${values.account}/things/${values.id}`; }",
  );
  expect(client).toContain(
    "export function partRef(values: { region: string; account: string; id: string; name: string; }): string { return `ref:${values.region}:${values.account}/things/${values.id}/parts/${values.name}`; }",
  );
  expect(client).toContain(
    "* ``a`\\*\\/${size}`. */ export function sizeRef(values: { size: number }): string { return `\\`a\\`\\\\*/$${values.size}`; }",
  );
});

test("the client isn't generated when two forms have one function name", async () => {
  const b = thing([
    tagging(PUT, forms),
    tagging(GET, [{ value: "other/{id}", builderFunction: "thingRef" }]),
  ]);
  const { failed } = await clients([file(b), file(part)]);
  expect(failed.get("blueprints/cloudflare/fixture.ts")).toBe(
    "the template thingRef of GET /tags's ref differs from the one of PUT /tags's ref. A function builds one form.",
  );
});
