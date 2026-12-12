import { expect, test } from "vitest";
import type { Field } from "../../schema/index.d.ts";
import { readOnlyValuesAreValues } from "../../cli/lib/checks/fields.ts";
import { toSubject } from "../../cli/lib/checks/subject.ts";
import { clients } from "../../cli/lib/writers/clients.ts";
import { blueprint, call, field, file } from "./fixtures.ts";

const GET = "GET /things";
const POST = "POST /things";

// A Cloudflare blueprint with `fields`, which POST creates and GET lists.
const thing = (fields: Field[]) =>
  blueprint("cloudflare/fixture/thing", {
    fields: [
      field("id"),
      ...fields.map((f) => ({
        ...f,
        setOnCreateBy: [POST] as [string],
        returnedBy: [GET] as [string],
      })),
    ],
    calls: [
      call(POST, {
        clientFunction: "createThing",
        sends: fields.map((f) => ({ path: f.name, field: f.name })),
      }),
      call(GET, {
        clientFunction: "listThings",
        returns: fields.map((f) => ({
          path: `result[].${f.name}`,
          field: f.name,
        })),
      }),
    ],
  });

// The client and the resource's module, with whitespace collapsed.
async function generate(fields: Field[]) {
  const { generated, failed } = await clients([file(thing(fields))]);
  expect(failed).toEqual(new Map());
  const collapse = (text: string) => text.replace(/\s+/g, " ");
  return {
    client: collapse(generated.get("blueprints/cloudflare/fixture.ts")!),
    resource: collapse(
      generated.get("blueprints/cloudflare/fixture/thing.ts")!,
    ),
  };
}

const checked = (kind: Partial<Field>) => {
  const subject = toSubject(file(thing([field("kind", kind)])));
  return readOnlyValuesAreValues(subject, [subject]);
};

// Modeled on a container registry's kind, whose list gives `default` for the
// account's own registry and whose POST refuses it.
const kind = field("kind", {
  type: "enum",
  values: ["ECR", "default"],
  readOnlyValues: { values: ["default"] },
});

test("a request's type leaves out the read-only values, and the response's and the resource's keep them", async () => {
  const { client, resource } = await generate([
    kind,
    field("kinds", {
      type: "list<enum>",
      values: ["ECR", "default"],
      readOnlyValues: { values: ["default"] },
    }),
  ]);
  expect(client).toContain(
    'type CreateThingInput = { kind?: Exclude<thing.ThingKind, "default">; kinds?: Array<Exclude<thing.ThingKinds, "default">>; };',
  );
  expect(client).toContain(
    "type ListThingsOutput = Array<{ kind?: thing.ThingKind; kinds?: Array<thing.ThingKinds>; }>;",
  );
  expect(resource).toContain("kind?: ThingKind; kinds?: Array<ThingKinds> };");
  expect(resource).toContain('kind: ["ECR", "default"]');
});

test("read-only values that are values of an enum field pass", () => {
  expect(checked(kind)).toEqual([]);
});

test("a read-only value that isn't in values is refused", () => {
  expect(
    checked({ ...kind, readOnlyValues: { values: ["default", "GAR"] } }),
  ).toEqual([
    "field kind.readOnlyValues names values that aren't in its values: GAR",
  ]);
});

test("read-only values on a field that isn't an enum are refused", () => {
  expect(checked({ ...kind, type: "integer", values: ["1"] })).toEqual([
    "field kind has readOnlyValues, and its type integer isn't an enum or a list or map of one",
  ]);
});
