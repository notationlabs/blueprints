import { expect, test } from "vitest";
import type { Call, Field } from "../../schema/index.d.ts";
import { listFieldsAreMappedWhole } from "../../cli/lib/checks/functions.ts";
import { toSubject } from "../../cli/lib/checks/subject.ts";
import { blueprint, call, field, file } from "./fixtures.ts";

// `ListFunctions` and `GET /domains` are the steps of the list operation.
const checked = (fields: Field[], calls: Call[]) => {
  const subject = toSubject(
    file(
      blueprint("aws/fixture/thing", {
        fields: [field("id"), ...fields],
        calls,
        operations: [
          {
            name: "list",
            steps: [{ oneOfCalls: ["ListFunctions", "GET /domains"] }],
            notes: [],
          },
        ],
      }),
    ),
  );
  return listFieldsAreMappedWhole(subject, [subject]);
};

const layers = field("Layers", { type: "list<string>" });

test("a list field mapped through a [] into its own list's entries is refused", () => {
  // Lambda's old Layers shape: each layer's Arn typed as the whole list.
  expect(
    checked(
      [layers],
      [
        call("GetFunction", {
          returns: [{ path: "Configuration.Layers[].Arn", field: "Layers" }],
        }),
        call("CreateFunction", {
          sends: [{ path: "Layers[].Arn", field: "Layers" }],
        }),
        call("ListFunctions", {
          returns: [{ path: "Functions[].Layers[].Arn", field: "Layers" }],
        }),
      ],
    ),
  ).toEqual([
    expect.stringContaining(
      "call GetFunction returns Configuration.Layers[].Arn, which maps the list field Layers and steps into a list that the field isn't inside.",
    ),
    expect.stringContaining(
      "call CreateFunction sends Layers[].Arn, which maps the list field Layers",
    ),
    expect.stringContaining(
      "call ListFunctions returns Functions[].Layers[].Arn, which maps the list field Layers",
    ),
  ]);
});

test("a list field mapped whole, entry by entry, or in each resource of a list that a call carries passes", () => {
  expect(
    checked(
      [layers],
      [
        call("GetFunction", {
          returns: [{ path: "Configuration.Layers", field: "Layers" }],
        }),
        call("CreateFunction", {
          sends: [{ path: "Layers[]", field: "Layers" }],
        }),
        call("ListFunctions", {
          returns: [{ path: "Functions[].Layers", field: "Layers" }],
        }),
        call("GET /domains", {
          returns: [{ path: "result.domains[].Layers", field: "Layers" }],
        }),
        call("POST /things", {
          sends: [{ path: "$[].Layers", field: "Layers" }],
          returns: [{ path: "result[].Layers", field: "Layers" }],
        }),
      ],
    ),
  ).toEqual([]);
});

test("a list field inside a list field passes with the outer list's []", () => {
  const rules = field("rules", {
    type: "list<object>",
    fields: [field("origins", { type: "list<string>" })],
  });
  expect(
    checked(
      [rules],
      [
        call("GetCors", {
          returns: [
            { path: "result.rules[].origins", field: "rules[].origins" },
          ],
        }),
        call("ListCors", {
          returns: [
            { path: "result[].rules[].origins", field: "rules[].origins" },
          ],
        }),
      ],
    ),
  ).toEqual([]);
});

test("a field that isn't a list is left to the other checks", () => {
  expect(
    checked(
      [field("Arn")],
      [
        call("GetFunction", {
          returns: [{ path: "Configuration.Layers[].Arn", field: "Arn" }],
        }),
      ],
    ),
  ).toEqual([]);
});
