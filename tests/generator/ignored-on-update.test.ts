import { expect, test } from "vitest";
import type { Field } from "../../schema/index.d.ts";
import { schemaErrors } from "../../cli/lib/checks/schema.ts";
import { ignoredOnUpdateByFits } from "../../cli/lib/checks/fields.ts";
import { toSubject } from "../../cli/lib/checks/subject.ts";
import { clients } from "../../cli/lib/writers/clients.ts";
import { blueprint, call, field, file } from "./fixtures.ts";

const GET = "GET /things/{id}";
const PUT = "PUT /things/{id}";
const PATCH = "PATCH /things/{id}";

// A blueprint in which PUT creates a thing and sets its `tags`, and GET reads them.
const thing = (tags: Partial<Field>) =>
  blueprint("cloudflare/fixture/thing", {
    fields: [
      field("id", {
        requiredBy: [{ call: PUT }, { call: PATCH }, { call: GET }],
      }),
      field("tags", {
        setOnCreateBy: [PUT],
        returnedBy: [GET],
        ...tags,
      }),
    ],
    calls: [
      call(PUT, {
        clientFunction: "putThing",
        sends: [
          { path: "id", field: "id", in: "path" },
          { path: "tags", field: "tags" },
        ],
        onOmittedFields: "removed",
      }),
      call(PATCH, {
        clientFunction: "updateThing",
        sends: [
          { path: "id", field: "id", in: "path" },
          { path: "tags", field: "tags" },
        ],
      }),
      call(GET, {
        clientFunction: "getThing",
        sends: [{ path: "id", field: "id", in: "path" }],
        returns: [{ path: "result.tags", field: "tags" }],
      }),
    ],
  });

const proof = { source: "https://example.com/model" };
const ignoredBy = (calls: [string, ...string[]]) => ({
  ignoredOnUpdateBy: { calls, proof },
});

test("ignoredOnUpdateBy needs its proof", () => {
  expect(
    schemaErrors(thing({ ignoredOnUpdateBy: { calls: [PUT] } as never })),
  ).toContainEqual(expect.stringContaining("ignoredOnUpdateBy.proof"));
});

test("ignoredOnUpdateBy passes when its calls are in setOnCreateBy, and is refused when one is not, or is in updatedBy or clearedBy too", () => {
  const problems = (tags: Partial<Field>) => {
    const subject = toSubject(file(thing(tags)));
    return ignoredOnUpdateByFits(subject, [subject]);
  };
  expect(problems(ignoredBy([PUT]))).toEqual([]);
  expect(problems(ignoredBy([PATCH]))).toContainEqual(
    `field tags.ignoredOnUpdateBy names ${PATCH}, which is missing from setOnCreateBy`,
  );
  expect(problems({ ...ignoredBy([PUT]), updatedBy: [PUT] })).toContainEqual(
    `field tags.ignoredOnUpdateBy names ${PUT}, which must not also be in updatedBy`,
  );
  expect(
    problems({
      ...ignoredBy([PUT]),
      clearedBy: [PUT],
      clearRequest: { omit: true },
    }),
  ).toContainEqual(
    `field tags.ignoredOnUpdateBy names ${PUT}, which must not also be in clearedBy`,
  );
});

test("ignoredOnUpdateBy leaves the client's types as they are", async () => {
  const generate = async (tags: Partial<Field>) => {
    const { generated, failed } = await clients([file(thing(tags))]);
    expect(failed).toEqual(new Map());
    return [...generated.values()];
  };
  expect(await generate(ignoredBy([PUT]))).toEqual(await generate({}));
});
