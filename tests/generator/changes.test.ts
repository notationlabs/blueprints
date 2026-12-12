import { expect, test } from "vitest";
import type { Field } from "../../schema/index.d.ts";
import { immutableIsNotReplaced } from "../../cli/lib/checks/fields.ts";
import { schemaErrors } from "../../cli/lib/checks/schema.ts";
import { toSubject } from "../../cli/lib/checks/subject.ts";
import { blueprint, field, file } from "./fixtures.ts";

const UPDATE = "PATCH /things/{id}";

const immutable: NonNullable<Field["immutable"]> = {
  note: "A PATCH keeps it.",
  proof: { source: "https://example.com/docs" },
};

const input = (parts: Partial<Field>) => field("name", parts);
const output = (parts: Partial<Field>) =>
  field("arn", { role: "output", ...parts });

const thing = (f: Field) =>
  blueprint("cloudflare/fixture/thing", { fields: [field("id"), f] });

// The schema's errors that are about the field after `id`. The fixture has
// none of the parts that the schema requires of a whole blueprint.
const errors = (f: Field) =>
  schemaErrors(thing(f)).filter((error) => error.startsWith("fields[1]"));

const inputOnly =
  "fields[1]: Only an `input` field can have `updatedBy` or `createOnly`. An `output` field that calls change as a side effect has `changedBy`, and one that can't change has `immutable`.";
const outputOnly =
  "fields[1]: Only an `output` field can have `changedBy` or `immutable`. An `input` field that calls can change has `updatedBy`, and one that can't be changed has `createOnly`.";

test("an input has updatedBy, createOnly, or neither when its changes aren't recorded", () => {
  expect(errors(input({ updatedBy: [UPDATE] }))).toEqual([]);
  expect(errors(input({ createOnly: true }))).toEqual([]);
  expect(errors(input({}))).toEqual([]);
  expect(errors(input({ updatedBy: [UPDATE], createOnly: true }))).toEqual([
    "fields[1]: `createOnly` says that no call changes the field, so a field with it has no `updatedBy`.",
  ]);
});

test("an output has changedBy, immutable, or neither when its changes aren't recorded", () => {
  expect(errors(output({ changedBy: [UPDATE] }))).toEqual([]);
  expect(errors(output({ immutable }))).toEqual([]);
  expect(errors(output({}))).toEqual([]);
  expect(errors(output({ changedBy: [UPDATE], immutable }))).toEqual([
    "fields[1]: `immutable` says that no call changes the field, so a field with it has no `changedBy`.",
  ]);
});

test("an input is refused the properties of an output, and an output those of an input", () => {
  expect(errors(output({ updatedBy: [UPDATE] }))).toEqual([inputOnly]);
  expect(errors(output({ createOnly: true }))).toEqual([inputOnly]);
  expect(errors(input({ changedBy: [UPDATE] }))).toEqual([outputOnly]);
  expect(errors(input({ immutable }))).toEqual([outputOnly]);
});

test("immutable needs a proof", () => {
  expect(errors(output({ immutable: {} as never }))).toEqual([
    expect.stringMatching(/^fields\[1\]\.immutable\.proof: /),
  ]);
  expect(errors(output({ immutable: true as never }))).toEqual([
    expect.stringMatching(/^fields\[1\]\.immutable: /),
  ]);
});

test("the names of calls are a list, also when there is one call", () => {
  expect(errors(input({ updatedBy: UPDATE as never }))).toEqual([
    expect.stringMatching(/^fields\[1\]\.updatedBy: /),
  ]);
});

test("immutable is refused inside a list or map, and inside an object that a call removes", () => {
  const problems = (outer: Partial<Field>) => {
    const subject = toSubject(
      file(
        thing(
          field("outer", {
            type: "object",
            fields: [output({ immutable })],
            ...outer,
          }),
        ),
      ),
    );
    return immutableIsNotReplaced(subject, [subject]);
  };
  expect(problems({})).toEqual([]);
  for (const type of ["list<object>", "map<string, object>"]) {
    expect(problems({ type })).toEqual([
      "field outer[].arn has immutable, and is inside a list or map, whose entries can be replaced",
    ]);
  }
  expect(
    problems({ clearedBy: [UPDATE], clearRequest: { omit: true } }),
  ).toEqual([
    "field outer.arn has immutable, and is inside outer, which a call in its clearedBy removes",
  ]);
});
