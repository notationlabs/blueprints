import fs from "node:fs";
import { expect, test } from "vitest";
import type {
  Blueprint,
  Call,
  CallRef,
  Field,
  Template,
} from "../../schema/index.d.ts";
import { uniqueErrors } from "../../cli/lib/checks/duplicates.ts";
import { readCallsMap } from "../../cli/lib/checks/fields.ts";
import {
  callsAreUsed,
  crossCallsResolve,
  otherCallsStandApart,
  referencesResolve,
} from "../../cli/lib/checks/references.ts";
import { schemaErrors } from "../../cli/lib/checks/schema.ts";
import { type Check, toSubject } from "../../cli/lib/checks/subject.ts";
import { callErrors } from "../../cli/lib/queries/errors.ts";
import { clients } from "../../cli/lib/writers/clients.ts";
import { blueprint, call, field, file } from "./fixtures.ts";

const PUT = "PUT /tags";
const GET = "GET /tags";
const THING = "cloudflare/fixture/thing";
const PART = "cloudflare/fixture/part";

const thingForm: Template = {
  value: "ref:{region}/things/{id}",
  function: "thingRef",
};
const partForm: Template = {
  value: "ref:{region}/things/{id}/parts/{name}",
  resource: PART,
  function: "partRef",
};

// The thing's tagging calls, which take the ARN-like `ref` of a thing or of
// one of its parts, as API Gateway's TagResource takes an API's or a stage's.
const tagging = (
  forms: [Template, ...Template[]] = [thingForm, partForm],
): Call[] => [
  call(PUT, {
    function: "putTags",
    sends: [
      { path: "ref", type: "string", required: true, template: forms },
      { path: "tags", field: "tags" },
    ],
  }),
  call(GET, {
    function: "getTags",
    sends: [{ path: "ref", type: "string", required: true, template: forms }],
    returns: [{ path: "result", field: "tags" }],
  }),
];

const BAD_KEY = "Tag keys can't start with aws:";

const tags = (parts: Partial<Field> = {}) =>
  field("tags", { type: "map<string, string>", ...parts });

const thing = (calls = tagging()) =>
  blueprint(THING, {
    fields: [field("id"), tags({ changeCall: PUT, readCall: GET })],
    calls,
    errors: [{ code: "bad", kind: "invalid input", status: 400 }],
  });

const ref = (name: string, owner = THING): CallRef => ({
  blueprint: owner,
  call: name,
});

const part = (parts: Partial<Field> = {}) =>
  blueprint(PART, {
    name: "Part",
    title: "fixture part",
    fields: [
      field("id"),
      field("name"),
      tags({
        changeCall: [ref(PUT)],
        readCall: [ref(GET)],
        refuses: [
          {
            input: "a key that starts with `aws:`",
            calls: [ref(PUT)],
            error: { code: "bad", kind: "invalid input", message: BAD_KEY },
          },
        ],
        ...parts,
      }),
    ],
  });

// The errors of `check` for the subject at `at` in `all`.
function run(check: Check, all: Blueprint[], at = 0) {
  const subjects = all.map((b) => toSubject(file(b)));
  return check(subjects[at]!, subjects);
}

test("the schema takes a call of another blueprint in changeCall, readCall and a refusal's calls, besides a name", () => {
  const stage = JSON.parse(
    fs.readFileSync("blueprints/aws/apigatewayv2/stage.json", "utf8"),
  ) as Blueprint;
  const field = stage.fields.find((f) => f.name === "Tags")!;
  const api = (name: string) => ({
    blueprint: "aws/apigatewayv2/api",
    call: name,
  });
  field.changeCall = [api("TagResource"), api("UntagResource")];
  field.readCall = ["GetStage", api("GetTags")];
  field.refuses![0]!.calls = ["CreateStage", api("TagResource")];
  expect(schemaErrors(stage)).toEqual([]);

  field.changeCall = [{ ...api("TagResource"), function: "x" } as CallRef];
  expect(schemaErrors(stage)).not.toEqual([]);
});

test("a field can name a call of another blueprint of its service whose template has a form of its resource", () => {
  const all = [part(), thing()];
  for (const check of [
    crossCallsResolve,
    referencesResolve,
    readCallsMap,
    otherCallsStandApart,
    uniqueErrors,
  ]) {
    expect(run(check, all, 0)).toEqual([]);
    expect(run(check, all, 1)).toEqual([]);
  }
  expect(run(callsAreUsed, all, 1)).toEqual([]);
});

test("a call that only another blueprint's field names is used", () => {
  const owner = thing();
  owner.fields[1] = tags({ changeCall: PUT });
  expect(run(callsAreUsed, [owner, part()])).toEqual([]);
  expect(run(callsAreUsed, [owner])).toEqual([
    `unused call in calls[]: ${GET}`,
  ]);
});

test("a call of another service, of a missing blueprint, or a missing call is refused", () => {
  const other = blueprint("cloudflare/other/thing", {
    calls: tagging([thingForm, partForm]),
    fields: [field("id"), tags()],
  });
  const named = part({
    changeCall: [
      ref(PUT, "cloudflare/other/thing"),
      ref(PUT, "cloudflare/fixture/none"),
      ref("DELETE /tags"),
      ref(PUT, PART),
    ],
  });
  expect(run(crossCallsResolve, [named, thing(), other])).toEqual([
    `field tags.changeCall names ${PUT} of cloudflare/other/thing, a blueprint of another service. A field can name a call of another blueprint of its own service only.`,
    `field tags.changeCall names ${PUT} of cloudflare/fixture/none, which is no blueprint of the service`,
    `field tags.changeCall names DELETE /tags of ${THING}, which is no call of that blueprint`,
    `field tags.changeCall names ${PUT} of ${PART}, its own blueprint. Name a call of its own blueprint by its name alone.`,
  ]);
});

test("a call without a template form of the referring blueprint is refused", () => {
  const all = [part(), thing(tagging([thingForm]))];
  const refused = (prop: string, name: string) =>
    `field tags.${prop} names ${name} of ${THING}, which sends no name with a template form whose resource is ${PART}. A field can name a call of another blueprint only when the call is made on its own resource.`;
  expect(run(crossCallsResolve, all)).toEqual([
    refused("changeCall", PUT),
    refused("readCall", GET),
    refused("refuses[0].calls", PUT),
  ]);
});

test("a refusal on a call of another blueprint names an error of that blueprint", () => {
  const owner = thing();
  owner.errors = [{ code: "other", kind: "invalid input" }];
  expect(run(crossCallsResolve, [part(), owner])).toEqual([
    `field tags.refuses[0].calls names ${PUT} of ${THING}, whose errors have no bad invalid input for the refusal's error`,
  ]);
  // The referring blueprint's own errors don't hold the error.
  expect(run(referencesResolve, [part(), owner])).toEqual([]);
});

test("a read call of another blueprint maps a field of the referring field's path", () => {
  const owner = thing();
  owner.calls[1]!.returns = [];
  expect(run(readCallsMap, [part(), owner])).toEqual([
    `field tags.readCall names ${GET} of ${THING}, and its returns don't map the field`,
  ]);
});

test("a refusal of another blueprint's field adds its message to the call's errors", () => {
  const owner = thing();
  const put = owner.calls[0]!;
  expect(callErrors(owner, put).map((e) => e.message)).toEqual([undefined]);
  expect(callErrors(owner, put, [owner, part()])).toEqual([
    expect.objectContaining({ code: "bad", status: 400, message: BAD_KEY }),
    expect.objectContaining({ code: "bad", status: 400, message: undefined }),
  ]);
  const get = owner.calls[1]!;
  expect(callErrors(owner, get, [owner, part()]).length).toBe(1);
});

test("the client has one method per call, whichever blueprints' fields name it", async () => {
  const source = async (named: Blueprint) => {
    const { generated, failed } = await clients([file(thing()), file(named)]);
    expect(failed).toEqual(new Map());
    return generated.get("blueprints/cloudflare/fixture.ts")!;
  };
  const without = await source(
    part({ changeCall: null, readCall: undefined, refuses: undefined }),
  );
  const named = await source(part());
  expect(named.match(/readonly putTags =/g)).toHaveLength(1);
  expect(named.match(/readonly getTags =/g)).toHaveLength(1);
  // The method's errors gain the refusal's message.
  expect(named.replace(/\s+/g, " ")).toContain(JSON.stringify(BAD_KEY));
  expect(without).not.toContain(BAD_KEY);
});
