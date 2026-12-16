import { expect, test } from "vitest";
import type { Field } from "../../schema/index.d.ts";
import { conditionalFieldsAreNotRequired } from "../../cli/lib/checks/fields.ts";
import { toSubject } from "../../cli/lib/checks/subject.ts";
import { requestOf, valueTypes } from "../../cli/lib/writers/client-types.ts";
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

test("a create-only option without a default can replace a group of required inputs", () => {
  const create = call(CREATE, { sends: [{ path: "config", field: "config" }] });
  const input = (option: Partial<Field>) => {
    const requiredWhen = { field: "config.preset", unset: true as const };
    const resource = blueprint("cloudflare/fixture/thing", {
      fields: [
        field("config", {
          type: "object",
          requiredBy: [{ call: CREATE }],
          fields: [
            field("preset", { setOnCreateBy: [CREATE], ...option }),
            field("dimensions", { type: "integer", requiredWhen }),
            field("metric", { requiredWhen }),
          ],
        }),
      ],
      calls: [create],
    });
    return requestOf(resource, create, valueTypes(resource)).type;
  };
  const omitted = { readWhenNeverSet: { omitted: true as const } };
  expect(input({ createOnly: true, ...omitted })).toBe(
    "{ config: { preset: string; dimensions?: number; metric?: string; } | { preset?: string; dimensions: number; metric: string; }; }",
  );
  const optional =
    "{ config: { preset?: string; dimensions?: number; metric?: string; }; }";
  expect(input(omitted)).toBe(optional);
  expect(
    input({ createOnly: true, readWhenNeverSet: { value: "default" } }),
  ).toBe(optional);
});
