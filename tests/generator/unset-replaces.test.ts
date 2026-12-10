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
      field("id", { required: [{ call: UPDATE }, { call: GET }] }),
      field("description", {
        createCall: CREATE,
        changeCall: UPDATE,
        readCall: GET,
        ...description,
      }),
    ],
    calls: [
      call(CREATE, {
        function: "createThing",
        sends: [{ path: "description", field: "description" }],
        returns: [{ path: "result.id", field: "id" }],
      }),
      call(UPDATE, {
        function: "updateThing",
        sends: [
          { path: "id", field: "id", in: "path" },
          { path: "description", field: "description" },
        ],
      }),
      call(GET, {
        function: "getThing",
        sends: [{ path: "id", field: "id", in: "path" }],
        returns: [{ path: "result.description", field: "description" }],
      }),
    ],
  });

const unsetReplaces = { proof: { source: "https://example.com/model" } };
const message =
  "`unsetReplaces` says that no call removes the field's value, so a field with it has no `unsetCall`.";

test("a field with unsetReplaces passes, and one that has an unsetCall too is refused", () => {
  expect(schemaErrors(thing({ unsetReplaces }))).not.toContainEqual(
    expect.stringContaining(message),
  );
  expect(
    schemaErrors(
      thing({
        unsetReplaces,
        unsetCall: UPDATE,
        unsetRequest: { value: '""' },
      }),
    ),
  ).toContainEqual(`fields[1]: ${message}`);
});

test("unsetReplaces leaves the client's types as they are", async () => {
  const generate = async (description: Partial<Field>) => {
    const { generated, failed } = await clients([file(thing(description))]);
    expect(failed).toEqual(new Map());
    return [...generated.values()];
  };
  expect(await generate({ unsetReplaces })).toEqual(await generate({}));
});
