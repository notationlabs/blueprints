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
  setOnCreateBy: [CREATE],
  updatedBy: [UPDATE],
  returnedBy: [GET],
  ...parts,
});

const calledBy = (
  ...calls: [string, ...string[]]
): NonNullable<Field["requiredBy"]> =>
  calls.map((c) => ({ call: c })) as NonNullable<Field["requiredBy"]>;

// The type of the GET call's response, with `fields` and `returns`, without
// the semicolon after an object's last member.
function response(fields: Field[], returns: { path: string; field: string }[]) {
  const b = blueprint("cloudflare/fixture/thing", {
    fields: [field("id"), ...fields],
    calls: [call(GET, { clientFunction: "getThing", returns })],
  });
  return responseOf(b, b.calls[0]!, valueTypes(b)).replace(/; }/g, " }");
}

test("a read can leave out a field whose default is omitted, and returns a field with a default value or a value that the provider assigns", () => {
  const requiredBy = calledBy(CREATE);
  expect(
    readMayOmit(
      field("a", set({ requiredBy, readWhenNeverSet: { omitted: true } })),
      false,
    ),
  ).toBe(true);
  expect(
    readMayOmit(field("a", set({ readWhenNeverSet: { value: "x" } })), false),
  ).toBe(false);
  expect(
    readMayOmit(
      field("a", set({ readWhenNeverSet: { assigned: true } })),
      false,
    ),
  ).toBe(false);
});

test("a read can leave out a field with omittedFromResponseWhen, whatever its default says", () => {
  const omittedFromResponseWhen = "The thing is being created.";
  expect(
    readMayOmit(
      field("a", {
        role: "output",
        returnedBy: [GET],
        omittedFromResponseWhen,
        readWhenNeverSet: { value: "Ready" },
      }),
      false,
    ),
  ).toBe(true);
  expect(
    readMayOmit(
      field(
        "a",
        set({ requiredBy: calledBy(CREATE, UPDATE), omittedFromResponseWhen }),
      ),
      true,
    ),
  ).toBe(true);
  expect(
    readMayOmit(
      field("a", {
        ...set({ omittedFromResponseWhen }),
        type: "object",
        fields: [
          field("on", { role: "output", readWhenNeverSet: { value: "false" } }),
        ],
      }),
      false,
    ),
  ).toBe(true);
});

test("a read returns a field that the provider sets", () => {
  expect(
    readMayOmit(field("a", { role: "output", returnedBy: [GET] }), false),
  ).toBe(false);
  expect(
    readMayOmit(field("a", { role: "output", returnedBy: [GET] }), true),
  ).toBe(false);
});

test("a read returns a top-level field that each create call requires, whether or not its change call requires it", () => {
  expect(
    readMayOmit(field("a", set({ requiredBy: calledBy(CREATE) })), false),
  ).toBe(false);
  expect(
    readMayOmit(
      field(
        "a",
        set({
          setOnCreateBy: [CREATE, "PUT /things/{id}"],
          requiredBy: calledBy(CREATE),
        }),
      ),
      false,
    ),
  ).toBe(true);
});

test("a read can leave out a nested field that a change call doesn't require, because the change call writes the outer field without it", () => {
  expect(
    readMayOmit(field("a", set({ requiredBy: calledBy(CREATE) })), true),
  ).toBe(true);
  expect(
    readMayOmit(
      field("a", set({ requiredBy: calledBy(CREATE, UPDATE) })),
      true,
    ),
  ).toBe(false);
});

test("a read can leave out a field that is required only under a condition, or that no call requires", () => {
  const requiredWhen = { field: "kind", is: ["Age"] };
  expect(readMayOmit(field("a", set({ requiredWhen })), true)).toBe(true);
  expect(readMayOmit(field("a", set()), false)).toBe(true);
  expect(readMayOmit(field("a", { returnedBy: [GET] }), false)).toBe(true);
});

test("a read can leave out a field that a call removes, unless a field inside it has a default value", () => {
  const removable = set({ requiredBy: calledBy(CREATE), clearedBy: [DELETE] });
  expect(readMayOmit(field("a", removable), false)).toBe(true);
  expect(
    readMayOmit(
      field("a", {
        ...removable,
        type: "object",
        fields: [
          field("on", { role: "output", readWhenNeverSet: { value: "false" } }),
        ],
      }),
      false,
    ),
  ).toBe(false);
});

test("the members of a field that a call returns whole are optional when the read can leave them out", () => {
  const rules = field("rules", {
    ...set({ requiredBy: calledBy(CREATE, UPDATE) }),
    type: "list<object>",
    fields: [
      field("id", set({ requiredBy: calledBy(CREATE, UPDATE) })),
      field("prefix", set({ readWhenNeverSet: { omitted: true } })),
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
            set({ type: "integer", requiredBy: calledBy(CREATE, UPDATE) }),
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
    ...set({ requiredBy: calledBy(CREATE, UPDATE) }),
    type: "object",
    fields: [
      field("bucket", set({ requiredBy: calledBy(CREATE, UPDATE) })),
      field("secret", {
        setOnCreateBy: [CREATE],
        updatedBy: [UPDATE],
        requiredBy: calledBy(CREATE, UPDATE),
      }),
    ],
  });
  expect(response([source], [{ path: "result.source", field: "source" }])).toBe(
    "{ result: { source: { bucket: string } } }",
  );
});

test("a field that a call returns whole leaves out the fields inside it that only another call returns", () => {
  const source = field("source", {
    ...set({ requiredBy: calledBy(CREATE, UPDATE) }),
    type: "object",
    fields: [
      field("bucket", set({ requiredBy: calledBy(CREATE, UPDATE) })),
      field("region", {
        ...set({ requiredBy: calledBy(CREATE, UPDATE) }),
        returnedBy: ["GET /things"],
      }),
    ],
  });
  expect(response([source], [{ path: "result.source", field: "source" }])).toBe(
    "{ result: { source: { bucket: string } } }",
  );
});

test("an object on a response path is optional when the read can leave out the field that it holds", () => {
  const sippy = field("sippy", {
    ...set({ clearedBy: [DELETE] }),
    type: "object",
    fields: [
      field("enabled", {
        type: "boolean",
        role: "output",
        returnedBy: [GET],
        readWhenNeverSet: { value: "false" },
      }),
      field("source", {
        ...set({
          requiredBy: calledBy(CREATE, UPDATE),
          readWhenNeverSet: { omitted: true },
        }),
        type: "object",
        fields: [
          field("provider", set({ requiredBy: calledBy(CREATE, UPDATE) })),
        ],
      }),
      field("destination", {
        ...set({ requiredBy: calledBy(CREATE, UPDATE) }),
        type: "object",
        fields: [
          field("provider", set({ requiredBy: calledBy(CREATE, UPDATE) })),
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

test("a field with omittedFromResponseWhen is optional in a response, and so is an object on a response path that holds it", () => {
  const status = field("status", {
    type: "enum",
    values: ["Ready", "Failed"],
    role: "output",
    returnedBy: [GET],
    omittedFromResponseWhen: "The thing is being created.",
    readWhenNeverSet: { value: "Ready" },
  });
  const config = field("config", {
    ...set({ requiredBy: calledBy(CREATE, UPDATE) }),
    type: "object",
    fields: [
      field("mode", {
        ...set({ requiredBy: calledBy(CREATE, UPDATE) }),
        omittedFromResponseWhen: "The thing is being created.",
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
      ...set({ clearedBy: [DELETE] }),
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
      ...set({ readWhenNeverSet: { omitted: true } }),
      type: "list<object>",
      fields: [field("name", set({ requiredBy: calledBy(CREATE, UPDATE) }))],
    }),
    field("preview", {
      ...set({ omittedFromResponseWhen: "The thing has no previews." }),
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
