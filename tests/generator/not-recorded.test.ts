import { expect, test } from "vitest";
import type { Error as BlueprintError, Field } from "../../schema/index.d.ts";
import {
  everySetterHasSetters,
  mappedFieldsAreReturned,
  neverReturnedIsNotMapped,
} from "../../cli/lib/checks/fields.ts";
import { schemaErrors } from "../../cli/lib/checks/schema.ts";
import { toSubject } from "../../cli/lib/checks/subject.ts";
import { callErrors } from "../../cli/lib/queries/errors.ts";
import { blueprint, call, field, file } from "./fixtures.ts";

const CREATE = "POST /things";
const UPDATE = "PATCH /things/{id}";
const GET = "GET /things/{id}";
const proof = { source: "https://example.com/docs" };

const thing = (f: Field, errors: BlueprintError[] = []) =>
  blueprint("cloudflare/fixture/thing", {
    fields: [field("id"), f],
    calls: [call(CREATE), call(UPDATE), call(GET)],
    errors,
  });

// The schema's errors at `path`. The fixture has none of the parts that the
// schema requires of a whole blueprint.
const errorsAt = (path: string, b: ReturnType<typeof thing>) =>
  schemaErrors(b).filter((error) => error.startsWith(path));

const check = (
  run: typeof neverReturnedIsNotMapped,
  b: ReturnType<typeof thing>,
) => {
  const subject = toSubject(file(b));
  return run(subject, [subject]);
};

test("a field has returnedBy, neverReturned, or neither when its reads aren't recorded", () => {
  const of = (parts: Partial<Field>) =>
    errorsAt("fields[1]", thing(field("secret", parts)));
  const message =
    "fields[1]: `neverReturned` says that no call returns the field, so a field with it has no `returnedBy`, `readWhenNeverSet` or `omittedFromResponseWhen`.";
  expect(of({})).toEqual([]);
  expect(of({ returnedBy: [GET] })).toEqual([]);
  expect(of({ neverReturned: { note: "Its hash is.", proof } })).toEqual([]);
  for (const read of [
    { returnedBy: [GET] as [string] },
    { readWhenNeverSet: { omitted: true as const } },
    { omittedFromResponseWhen: "While it is made." },
  ]) {
    expect(of({ neverReturned: { proof }, ...read })).toEqual([message]);
  }
});

test("neverReturned, everyCall, everySetter and withoutCode need a proof", () => {
  const claim = {} as never;
  expect(
    errorsAt("fields[1]", thing(field("a", { neverReturned: claim }))),
  ).toEqual([expect.stringMatching(/^fields\[1\]\.neverReturned\.proof: /)]);
  expect(
    errorsAt(
      "fields[1]",
      thing(
        field("a", {
          rejectedInputs: [
            {
              valueOrPattern: "x",
              error: { kind: "invalid input" },
              everySetter: claim,
            },
          ],
        }),
      ),
    ),
  ).toEqual([
    expect.stringMatching(
      /^fields\[1\]\.rejectedInputs\[0\]\.everySetter\.proof: /,
    ),
  ]);
  for (const key of ["everyCall", "withoutCode"]) {
    expect(
      errorsAt(
        "errors[0]",
        thing(field("a"), [{ kind: "retry", status: 503, [key]: claim }]),
      ),
    ).toEqual([
      expect.stringMatching(new RegExp(`^errors\\[0\\]\\.${key}\\.proof: `)),
    ]);
  }
});

test("an error has calls, everyCall, or neither when its calls aren't recorded, and not a code and withoutCode", () => {
  const of = (parts: Partial<BlueprintError>) =>
    errorsAt(
      "errors[0]",
      thing(field("a"), [{ kind: "retry", ...parts } as BlueprintError]),
    );
  expect(of({ code: "1" })).toEqual([]);
  expect(of({ code: "1", calls: [GET] })).toEqual([]);
  expect(of({ code: "1", everyCall: { proof } })).toEqual([]);
  expect(of({ code: "1", calls: [GET], everyCall: { proof } })).toEqual([
    "errors[0]: An error has `calls` or `everyCall`, or neither when it isn't recorded which calls can return it.",
  ]);
  expect(of({ message: "Busy.", withoutCode: { proof } })).toEqual([]);
  expect(of({ code: "1", withoutCode: { proof } })).toEqual([
    "errors[0]: An error with `withoutCode` has no `code`.",
  ]);
});

test("an error can match an answer of any call when its calls aren't recorded, as when it has everyCall", () => {
  const unscoped = { code: "1", kind: "retry" } as const;
  for (const error of [unscoped, { ...unscoped, everyCall: { proof } }]) {
    const b = thing(field("a"), [error]);
    for (const c of b.calls) {
      expect(callErrors(b, c)).toMatchObject([{ code: "1", kind: "retry" }]);
    }
  }
});

test("neverReturned is refused on a field that a call's returns map, or that has a mapped field inside it", () => {
  const secret = field("secret", {
    type: "object",
    fields: [field("key")],
    neverReturned: { proof },
  });
  const returning = (mapped: string) => {
    const b = thing(secret);
    b.calls[2] = call(GET, { returns: [{ path: "result.x", field: mapped }] });
    return check(neverReturnedIsNotMapped, b);
  };
  const message = `field secret has neverReturned, and the returns of ${GET} map it`;
  expect(check(neverReturnedIsNotMapped, thing(secret))).toEqual([]);
  expect(returning("id")).toEqual([]);
  expect(returning("secret")).toEqual([message]);
  expect(returning("secret.key")).toEqual([message]);
});

test("everySetter is refused on a field without a recorded call that sets it or the field that it is inside", () => {
  const rejected: Partial<Field> = {
    rejectedInputs: [
      {
        valueOrPattern: "x",
        error: { kind: "invalid input" },
        everySetter: { proof },
      },
    ],
  };
  const message =
    "field a.rejectedInputs[0] has everySetter, and no call is recorded to set the field";
  const run = (f: Field) => check(everySetterHasSetters, thing(f));
  expect(run(field("a", rejected))).toEqual([message]);
  expect(run(field("a", { ...rejected, updatedBy: [UPDATE] }))).toEqual([]);
  expect(
    run(
      field("outer", {
        type: "object",
        setOnCreateBy: [CREATE],
        fields: [field("a", rejected)],
      }),
    ),
  ).toEqual([]);
});

test("a field that a call's returns map is refused without returnedBy", () => {
  const run = (parts: Partial<Field>) => {
    const b = thing(field("a", parts));
    b.calls[2] = call(GET, { returns: [{ path: "result.a", field: "a" }] });
    return check(mappedFieldsAreReturned, b);
  };
  expect(run({ returnedBy: [GET] })).toEqual([]);
  expect(run({})).toEqual([
    `field a has no returnedBy, and the returns of ${GET} map it`,
  ]);
});
