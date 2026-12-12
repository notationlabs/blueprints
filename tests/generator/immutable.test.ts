import { expect, test } from "vitest";
import type { Field, Note } from "../../schema/index.d.ts";
import {
  immutableIsNotReplaced,
  immutableIsProved,
} from "../../cli/lib/checks/fields.ts";
import { schemaErrors } from "../../cli/lib/checks/schema.ts";
import { toSubject } from "../../cli/lib/checks/subject.ts";
import type { Check } from "../../cli/lib/checks/subject.ts";
import { blueprint, field, file } from "./fixtures.ts";

const UPDATE = "PATCH /things/{id}";

const proved: Note = {
  path: "immutable",
  behaviour: "A PATCH keeps it.",
  proof: { source: "https://example.com/docs" },
};

const arn = (parts: Partial<Field> = {}) =>
  field("arn", { role: "output", immutable: true, notes: [proved], ...parts });

const thing = (...fields: Field[]) =>
  blueprint("cloudflare/fixture/thing", { fields: [field("id"), ...fields] });

// The schema's errors that are about the field after `id`. The fixture has
// none of the parts that the schema requires of a whole blueprint.
const refusals = (f: Field) =>
  schemaErrors(thing(f)).filter((error) => error.startsWith("fields[1]"));

const problems = (check: Check, ...fields: Field[]) => {
  const subject = toSubject(file(thing(...fields)));
  return check(subject, [subject]);
};

test("the schema takes immutable on an output", () => {
  expect(refusals(arn())).toEqual([]);
});

test("the schema refuses immutable on an input", () => {
  expect(refusals(arn({ role: "input" }))).toEqual([
    "fields[1]: Only an `output` field can have `immutable`. An `input` field that can't be changed has `changeCall` `null`.",
  ]);
});

test("the schema refuses immutable beside a changeCall", () => {
  expect(refusals(arn({ changeCall: UPDATE }))).toEqual([
    "fields[1]: `immutable` says that no call changes the field, so a field with it has no `changeCall`.",
  ]);
});

test("the schema takes changeCall null on an input and refuses it on an output, which can name the calls that change it", () => {
  expect(refusals(field("name", { changeCall: null }))).toEqual([]);
  expect(
    refusals(field("modified", { role: "output", changeCall: UPDATE })),
  ).toEqual([]);
  expect(refusals(field("arn", { role: "output", changeCall: null }))).toEqual([
    "fields[1]: An `output` field that can't change has `immutable`, not `changeCall` `null`.",
  ]);
});

test("immutable needs a note with the path immutable whose proof isn't assumed", () => {
  const unproved = [
    "field arn has immutable, and no note with the path immutable proves it. Leave immutable out when there is no proof.",
  ];
  expect(problems(immutableIsProved, arn())).toEqual([]);
  expect(problems(immutableIsProved, arn({ notes: [] }))).toEqual(unproved);
  const { path, ...pathless } = proved;
  expect(problems(immutableIsProved, arn({ notes: [pathless] }))).toEqual(
    unproved,
  );
  expect(
    problems(immutableIsProved, arn({ notes: [{ ...proved, assumed: true }] })),
  ).toEqual(unproved);
});

test("immutable is refused inside a list or map, and inside an object that a call removes", () => {
  const outer = (parts: Partial<Field>) =>
    field("outer", { type: "object", fields: [arn()], ...parts });
  expect(problems(immutableIsNotReplaced, arn(), outer({}))).toEqual([]);
  for (const type of ["list<object>", "map<string, object>"]) {
    expect(problems(immutableIsNotReplaced, outer({ type }))).toEqual([
      "field outer[].arn has immutable, and is inside a list or map, whose entries can be replaced",
    ]);
  }
  expect(
    problems(
      immutableIsNotReplaced,
      outer({ unsetCall: UPDATE, unsetRequest: { omit: true } }),
    ),
  ).toEqual([
    "field outer.arn has immutable, and is inside outer, which its unsetCall removes",
  ]);
});
