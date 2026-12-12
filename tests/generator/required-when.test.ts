import { expect, test } from "vitest";
import type { Field } from "../../schema/index.d.ts";
import { conditionalFieldsAreNotRequired } from "../../cli/lib/checks/fields.ts";
import { toSubject } from "../../cli/lib/checks/subject.ts";
import { blueprint, call, field, file } from "./fixtures.ts";

// Fixture modeled on a Worker version's bindings, whose members each belong to
// some binding types.
const CREATE = "POST /things";
const type = field("type", { requiredBy: [{ call: CREATE }] });

const checked = (member: Partial<Field>, top: Partial<Field> = {}) => {
  const subject = toSubject(
    file(
      blueprint("cloudflare/fixture/thing", {
        fields: [
          field("id"),
          field("name", top),
          field("bindings", {
            type: "list<object>",
            fields: [type, field("bucket_name", member)],
          }),
        ],
        calls: [call(CREATE)],
      }),
    ),
  );
  return conditionalFieldsAreNotRequired(subject, [subject]);
};

const when = { field: "bindings[].type", is: ["r2_bucket"] };

test("a nested field with requiredBy and requiredWhen is refused", () => {
  expect(
    checked({ requiredBy: [{ call: CREATE }], requiredWhen: when }),
  ).toEqual([
    `nested field bindings[].bucket_name has requiredBy and requiredWhen, so the client requires it on each call that requiredBy names. Give a nested field that the provider requires only under a condition requiredWhen and no requiredBy.`,
  ]);
});

test("a nested field with requiredBy and acceptedWhen is refused", () => {
  expect(
    checked({ requiredBy: [{ call: CREATE }], acceptedWhen: when }),
  ).toEqual([
    expect.stringContaining(
      "nested field bindings[].bucket_name has requiredBy and acceptedWhen,",
    ),
  ]);
});

test("a nested field with both conditions names both", () => {
  expect(
    checked({
      requiredBy: [{ call: CREATE }],
      requiredWhen: when,
      acceptedWhen: when,
    }),
  ).toEqual([
    expect.stringContaining(
      "has requiredBy and requiredWhen and acceptedWhen,",
    ),
  ]);
});

test("a nested field with only required or only a condition passes", () => {
  expect(checked({ requiredBy: [{ call: CREATE }] })).toEqual([]);
  expect(checked({ requiredWhen: when })).toEqual([]);
  expect(checked({ acceptedWhen: when })).toEqual([]);
});

test("a top-level field may have required and a condition", () => {
  const top = { field: "id", set: true as const };
  expect(
    checked({}, { requiredBy: [{ call: CREATE }], requiredWhen: top }),
  ).toEqual([]);
  expect(
    checked({}, { requiredBy: [{ call: CREATE }], acceptedWhen: top }),
  ).toEqual([]);
});
