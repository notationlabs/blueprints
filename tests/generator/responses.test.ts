import { expect, test } from "vitest";
import type { Field } from "../../schema/index.d.ts";
import {
  readMayOmit,
  responseOf,
  valueTypes,
} from "../../cli/lib/writers/client-types.ts";
import { blueprint, call, field } from "./fixtures.ts";

const CREATE = "POST /things";
const UPDATE = "PATCH /things/{id}";
const GET = "GET /things/{id}";
const DELETE = "DELETE /things/{id}";

const set = (parts: Partial<Field> = {}): Partial<Field> => ({
  createCall: CREATE,
  changeCall: UPDATE,
  readCall: GET,
  ...parts,
});

const requiredBy = (
  ...calls: [string, ...string[]]
): NonNullable<Field["required"]> =>
  calls.map((c) => ({ call: c })) as NonNullable<Field["required"]>;

// The type of the GET call's response, with `fields` and `returns`, without
// the semicolon after an object's last member.
function response(fields: Field[], returns: { path: string; field: string }[]) {
  const b = blueprint("cloudflare/fixture/thing", {
    fields: [field("id"), ...fields],
    calls: [call(GET, { function: "getThing", returns })],
  });
  return responseOf(b, b.calls[0]!, valueTypes(b)).replace(/; }/g, " }");
}

test("a read can leave out a field whose default is omitted, and returns a field with a default value or a value that the provider assigns", () => {
  const required = requiredBy(CREATE);
  expect(
    readMayOmit(
      field("a", set({ required, default: { omitted: true } })),
      false,
    ),
  ).toBe(true);
  expect(readMayOmit(field("a", set({ default: { value: "x" } })), false)).toBe(
    false,
  );
  expect(
    readMayOmit(field("a", set({ default: { assigned: true } })), false),
  ).toBe(false);
});

test("a read can leave out a field with omittedWhen, whatever its default says", () => {
  const omittedWhen = "The thing is being created.";
  expect(
    readMayOmit(
      field("a", {
        role: "output",
        readCall: GET,
        omittedWhen,
        default: { value: "Ready" },
      }),
      false,
    ),
  ).toBe(true);
  expect(
    readMayOmit(
      field("a", set({ required: requiredBy(CREATE, UPDATE), omittedWhen })),
      true,
    ),
  ).toBe(true);
  expect(
    readMayOmit(
      field("a", {
        ...set({ omittedWhen }),
        type: "object",
        fields: [field("on", { role: "output", default: { value: "false" } })],
      }),
      false,
    ),
  ).toBe(true);
});

test("a read returns a field that the provider sets", () => {
  expect(
    readMayOmit(field("a", { role: "output", readCall: GET }), false),
  ).toBe(false);
  expect(readMayOmit(field("a", { role: "output", readCall: GET }), true)).toBe(
    false,
  );
});

test("a read returns a top-level field that each create call requires, whether or not its change call requires it", () => {
  expect(
    readMayOmit(field("a", set({ required: requiredBy(CREATE) })), false),
  ).toBe(false);
  expect(
    readMayOmit(
      field(
        "a",
        set({
          createCall: [CREATE, "PUT /things/{id}"],
          required: requiredBy(CREATE),
        }),
      ),
      false,
    ),
  ).toBe(true);
});

test("a read can leave out a nested field that a change call doesn't require, because the change call writes the outer field without it", () => {
  expect(
    readMayOmit(field("a", set({ required: requiredBy(CREATE) })), true),
  ).toBe(true);
  expect(
    readMayOmit(
      field("a", set({ required: requiredBy(CREATE, UPDATE) })),
      true,
    ),
  ).toBe(false);
});

test("a read can leave out a field that is required only under a condition, or that no call requires", () => {
  const requiredWhen = { field: "kind", is: ["Age"] };
  expect(readMayOmit(field("a", set({ requiredWhen })), true)).toBe(true);
  expect(readMayOmit(field("a", set()), false)).toBe(true);
  expect(readMayOmit(field("a", { readCall: GET }), false)).toBe(true);
});

test("a read can leave out a field that a call removes, unless a field inside it has a default value", () => {
  const removable = set({ required: requiredBy(CREATE), unsetCall: DELETE });
  expect(readMayOmit(field("a", removable), false)).toBe(true);
  expect(
    readMayOmit(
      field("a", {
        ...removable,
        type: "object",
        fields: [field("on", { role: "output", default: { value: "false" } })],
      }),
      false,
    ),
  ).toBe(false);
});

test("the members of a field that a call returns whole are optional when the read can leave them out", () => {
  const rules = field("rules", {
    ...set({ required: requiredBy(CREATE, UPDATE) }),
    type: "list<object>",
    fields: [
      field("id", set({ required: requiredBy(CREATE, UPDATE) })),
      field("prefix", set({ default: { omitted: true } })),
      field(
        "age",
        set({
          type: "integer",
          requiredWhen: { field: "rules[].kind", is: ["Age"] },
        }),
      ),
      field("transition", {
        ...set(),
        type: "object",
        fields: [
          field(
            "after",
            set({ type: "integer", required: requiredBy(CREATE, UPDATE) }),
          ),
        ],
      }),
    ],
  });
  expect(response([rules], [{ path: "result.rules", field: "rules" }])).toBe(
    "{ result: { rules: Array<{ id: string; prefix?: string; age?: number; transition?: { after: number } }> } }",
  );
});

test("a field that a call returns whole leaves out the fields inside it that no call returns", () => {
  const source = field("source", {
    ...set({ required: requiredBy(CREATE, UPDATE) }),
    type: "object",
    fields: [
      field("bucket", set({ required: requiredBy(CREATE, UPDATE) })),
      field("secret", {
        createCall: CREATE,
        changeCall: UPDATE,
        required: requiredBy(CREATE, UPDATE),
      }),
    ],
  });
  expect(response([source], [{ path: "result.source", field: "source" }])).toBe(
    "{ result: { source: { bucket: string } } }",
  );
});

test("a field that a call returns whole leaves out the fields inside it that only another call returns", () => {
  const source = field("source", {
    ...set({ required: requiredBy(CREATE, UPDATE) }),
    type: "object",
    fields: [
      field("bucket", set({ required: requiredBy(CREATE, UPDATE) })),
      field("region", {
        ...set({ required: requiredBy(CREATE, UPDATE) }),
        readCall: "GET /things",
      }),
    ],
  });
  expect(response([source], [{ path: "result.source", field: "source" }])).toBe(
    "{ result: { source: { bucket: string } } }",
  );
});

test("an object on a response path is optional when the read can leave out the field that it holds", () => {
  const sippy = field("sippy", {
    ...set({ unsetCall: DELETE }),
    type: "object",
    fields: [
      field("enabled", {
        type: "boolean",
        role: "output",
        readCall: GET,
        default: { value: "false" },
      }),
      field("source", {
        ...set({
          required: requiredBy(CREATE, UPDATE),
          default: { omitted: true },
        }),
        type: "object",
        fields: [
          field("provider", set({ required: requiredBy(CREATE, UPDATE) })),
        ],
      }),
      field("destination", {
        ...set({ required: requiredBy(CREATE, UPDATE) }),
        type: "object",
        fields: [
          field("provider", set({ required: requiredBy(CREATE, UPDATE) })),
        ],
      }),
    ],
  });
  expect(
    response(
      [sippy],
      [
        { path: "result.enabled", field: "sippy.enabled" },
        { path: "result.source.provider", field: "sippy.source.provider" },
        {
          path: "result.destination.provider",
          field: "sippy.destination.provider",
        },
      ],
    ),
  ).toBe(
    "{ result: { enabled: boolean; source?: { provider: string }; destination: { provider: string } } }",
  );
});

test("a field with omittedWhen is optional in a response, and so is an object on a response path that holds it", () => {
  const status = field("status", {
    type: "enum",
    values: ["Ready", "Failed"],
    role: "output",
    readCall: GET,
    omittedWhen: "The thing is being created.",
    default: { value: "Ready" },
  });
  const config = field("config", {
    ...set({ required: requiredBy(CREATE, UPDATE) }),
    type: "object",
    fields: [
      field("mode", {
        ...set({ required: requiredBy(CREATE, UPDATE) }),
        omittedWhen: "The thing is being created.",
      }),
    ],
  });
  expect(
    response(
      [status, config],
      [
        { path: "result.status", field: "status" },
        { path: "result.config.mode", field: "config.mode" },
      ],
    ),
  ).toBe("{ result: { status?: ThingStatus; config: { mode?: string } } }");
});

test("an object on a response path that holds no field, or that stands for a top-level field, is required", () => {
  const fields = [
    field("note", set()),
    field("cors", {
      ...set({ unsetCall: DELETE }),
      type: "object",
      fields: [field("rules", set({ type: "list<string>" }))],
    }),
  ];
  expect(response(fields, [{ path: "result.note", field: "note" }])).toBe(
    "{ result: { note?: string } }",
  );
  expect(
    response(fields, [{ path: "result.rules", field: "cors.rules" }]),
  ).toBe("{ result: { rules?: Array<string> } }");
});

test("an object on a response path that stands for a top-level field is optional when the field says that it can be omitted, unless it is the answer's first segment", () => {
  const fields = [
    field("modules", {
      ...set({ default: { omitted: true } }),
      type: "list<object>",
      fields: [field("name", set({ required: requiredBy(CREATE, UPDATE) }))],
    }),
    field("preview", {
      ...set({ omittedWhen: "The thing has no previews." }),
      type: "object",
      fields: [field("env", set())],
    }),
  ];
  expect(
    response(fields, [
      { path: "result.modules[].name", field: "modules[].name" },
      { path: "result.preview.env", field: "preview.env" },
    ]),
  ).toBe(
    "{ result: { modules?: Array<{ name: string }>; preview?: { env?: string } } }",
  );
  expect(response(fields, [{ path: "result.env", field: "preview.env" }])).toBe(
    "{ result: { env?: string } }",
  );
});
