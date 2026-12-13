import { expect, test } from "vitest";
import type { Field } from "../../schema/index.d.ts";
import { schemaErrors } from "../../cli/lib/checks/schema.ts";
import { clients } from "../../cli/lib/writers/clients.ts";
import { blueprint, call, field, file } from "./fixtures.ts";

const GET = "GET /things/{id}";
const CREATE = "POST /things";
const UPDATE = "PATCH /things/{id}";

// A blueprint whose `description` POST sets, PATCH changes and GET reads.
const thing = (description: Partial<Field>) =>
  blueprint("cloudflare/fixture/thing", {
    fields: [
      field("id", { requiredBy: [{ call: UPDATE }, { call: GET }] }),
      field("description", {
        setOnCreateBy: [CREATE],
        updatedBy: [UPDATE],
        returnedBy: [GET],
        ...description,
      }),
    ],
    calls: [
      call(CREATE, {
        clientFunction: "createThing",
        sends: [{ path: "description", field: "description" }],
        returns: [{ path: "result.id", field: "id" }],
      }),
      call(UPDATE, {
        clientFunction: "updateThing",
        sends: [
          { path: "id", field: "id", in: "path" },
          { path: "description", field: "description" },
        ],
      }),
      call(GET, {
        clientFunction: "getThing",
        sends: [{ path: "id", field: "id", in: "path" }],
        returns: [{ path: "result.description", field: "description" }],
      }),
    ],
  });

const cannotClear = { proof: { source: "https://example.com/model" } };
const message =
  "`cannotClear` says that no call removes the field's value, so a field with it has no `clearedBy`.";

test("a field with cannotClear passes, and one that has clearedBy too is refused", () => {
  expect(schemaErrors(thing({ cannotClear }))).not.toContainEqual(
    expect.stringContaining(message),
  );
  expect(
    schemaErrors(
      thing({
        cannotClear,
        clearedBy: [UPDATE],
        clearRequest: { value: '""' },
      }),
    ),
  ).toContainEqual(`fields[1]: ${message}`);
});

test("cannotClear leaves the client's types as they are", async () => {
  const generate = async (description: Partial<Field>) => {
    const { generated, failed } = await clients([file(thing(description))]);
    expect(failed).toEqual(new Map());
    return [...generated.values()];
  };
  expect(await generate({ cannotClear })).toEqual(await generate({}));
});
