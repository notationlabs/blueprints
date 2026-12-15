import { expect, test } from "vitest";
import type { Blueprint, Field } from "../../schema/index.d.ts";
import { rotationCallsReturn } from "../../cli/lib/checks/fields.ts";
import { lookupsMatchOperations } from "../../cli/lib/checks/operations.ts";
import { referencesResolve } from "../../cli/lib/checks/references.ts";
import { schemaErrors } from "../../cli/lib/checks/schema.ts";
import { toSubject } from "../../cli/lib/checks/subject.ts";
import { clients } from "../../cli/lib/writers/clients.ts";
import { blueprint, call, field, file } from "./fixtures.ts";

const POST = "POST /things";
const GET = "GET /things/{id}";
const LIST = "GET /things";
const ROLL = "PUT /things/{id}/secret";

const proof = { source: "https://example.com/model" };

const base = (parts: Partial<Blueprint> = {}, secret: Partial<Field> = {}) =>
  blueprint("cloudflare/fixture/thing", {
    identity: { fields: ["id"], notes: [] },
    fields: [
      field("id", { role: "output", returnedBy: [POST, GET, LIST] }),
      field("name", { setOnCreateBy: [POST], returnedBy: [POST, GET, LIST] }),
      field("secret", {
        role: "output",
        sensitive: true,
        returnedBy: [POST, ROLL],
        changedBy: [ROLL],
        ...secret,
      }),
    ],
    calls: [
      call(POST, {
        clientFunction: "createThing",
        sends: [{ path: "name", field: "name" }],
        returns: [
          { path: "result.id", field: "id" },
          { path: "result.name", field: "name" },
          { path: "result.secret", field: "secret" },
        ],
      }),
      call(GET, {
        clientFunction: "getThing",
        sends: [{ path: "id", field: "id", in: "path" }],
        returns: [
          { path: "result.id", field: "id" },
          { path: "result.name", field: "name" },
        ],
      }),
      call(LIST, {
        clientFunction: "listThings",
        returns: [
          { path: "result[].id", field: "id" },
          { path: "result[].name", field: "name" },
        ],
      }),
      call(ROLL, {
        clientFunction: "rollThing",
        sends: [{ path: "id", field: "id", in: "path" }],
        returns: [{ path: "result", field: "secret" }],
      }),
    ],
    operations: [
      { name: "create", steps: [{ oneOfCalls: [POST] }], notes: [] },
      { name: "read", steps: [{ oneOfCalls: [GET] }], notes: [] },
      { name: "list", steps: [{ oneOfCalls: [LIST] }], notes: [] },
    ],
    ...parts,
  });

const lookup = {
  fields: ["name"] as [string, ...string[]],
  via: "list" as const,
  unique: false,
  mutable: true,
  normalization: "trim-or-null" as const,
  proof,
};

const issuance = {
  propagation: "eventual" as const,
  onlyReturnedBy: true,
  proof,
};

const rotation = {
  call: ROLL,
  preservesIdentity: true,
  invalidatesPrevious: true,
  propagation: "eventual" as const,
  proof,
};

test("lookups, issuance, rotation, and duplicate onCreateIfExists validate with proof", () => {
  const full = base(
    {
      identity: { fields: ["id"], lookups: [lookup], notes: [] },
      operations: [
        {
          name: "create",
          steps: [{ oneOfCalls: [POST] }],
          onCreateIfExists: { sameInput: "duplicate", proof },
          notes: [],
        },
        { name: "read", steps: [{ oneOfCalls: [GET] }], notes: [] },
        { name: "list", steps: [{ oneOfCalls: [LIST] }], notes: [] },
      ],
    },
    { issuance, rotation },
  );
  expect(schemaErrors(full)).toEqual([]);

  expect(
    schemaErrors(
      base({
        identity: {
          fields: ["id"],
          lookups: [{ fields: ["name"], via: "list", unique: true } as never],
          notes: [],
        },
      }),
    ),
  ).toContainEqual(expect.stringContaining("identity.lookups[0].proof"));

  expect(
    schemaErrors(
      base(
        {},
        {
          issuance: { propagation: "eventual", onlyReturnedBy: true } as never,
        },
      ),
    ),
  ).toContainEqual(expect.stringContaining("issuance.proof"));

  expect(
    schemaErrors(
      base(
        {},
        {
          rotation: {
            call: ROLL,
            preservesIdentity: true,
            invalidatesPrevious: true,
          } as never,
        },
      ),
    ),
  ).toContainEqual(expect.stringContaining("rotation.proof"));
});

test("issuance and rotation are only allowed on sensitive output fields", () => {
  expect(
    schemaErrors(base({}, { sensitive: undefined, issuance })),
  ).toContainEqual(
    expect.stringContaining(
      "Only a `sensitive` `output` field can have `issuance` or `rotation`.",
    ),
  );
  expect(
    schemaErrors(base({}, { role: "input", changedBy: undefined, rotation })),
  ).toContainEqual(
    expect.stringContaining(
      "Only a `sensitive` `output` field can have `issuance` or `rotation`.",
    ),
  );
});

test("referencesResolve checks lookup fields and rotation.call", () => {
  const badLookup = toSubject(
    file(
      base({
        identity: {
          fields: ["id"],
          lookups: [{ ...lookup, fields: ["missing"] }],
          notes: [],
        },
      }),
    ),
  );
  expect(referencesResolve(badLookup, [badLookup])).toContainEqual(
    "identity.lookups[0].fields references unknown field: missing",
  );

  const badRotation = toSubject(
    file(base({}, { rotation: { ...rotation, call: "POST /missing" } })),
  );
  expect(referencesResolve(badRotation, [badRotation])).toContainEqual(
    "field secret.rotation.call references unknown call: POST /missing",
  );
});

test("rotationCallsReturn requires rotation.call to be in returnedBy", () => {
  const ok = toSubject(file(base({}, { rotation })));
  expect(rotationCallsReturn(ok, [ok])).toEqual([]);

  const missing = toSubject(file(base({}, { returnedBy: [POST], rotation })));
  expect(rotationCallsReturn(missing, [missing])).toContainEqual(
    `field secret.rotation.call names ${ROLL}, which is not in its returnedBy`,
  );
});

test("lookupsMatchOperations requires the matching read or list operation", () => {
  const ok = toSubject(
    file(
      base({
        identity: { fields: ["id"], lookups: [lookup], notes: [] },
      }),
    ),
  );
  expect(lookupsMatchOperations(ok, [ok])).toEqual([]);

  const missingList = toSubject(
    file(
      base({
        identity: { fields: ["id"], lookups: [lookup], notes: [] },
        operations: [
          { name: "create", steps: [{ oneOfCalls: [POST] }], notes: [] },
          { name: "read", steps: [{ oneOfCalls: [GET] }], notes: [] },
        ],
      }),
    ),
  );
  expect(lookupsMatchOperations(missingList, [missingList])).toContainEqual(
    'identity.lookups[0] uses via "list", and the blueprint has no list operation',
  );
});

test("capability metadata does not change generated client code", async () => {
  const generate = async (b: Blueprint) => {
    const { generated, failed } = await clients([file(b)]);
    expect(failed).toEqual(new Map());
    return [...generated.values()];
  };
  const plain = base();
  const annotated = base(
    {
      identity: { fields: ["id"], lookups: [lookup], notes: [] },
      operations: [
        {
          name: "create",
          steps: [{ oneOfCalls: [POST] }],
          onCreateIfExists: { sameInput: "duplicate", proof },
          notes: [],
        },
        { name: "read", steps: [{ oneOfCalls: [GET] }], notes: [] },
        { name: "list", steps: [{ oneOfCalls: [LIST] }], notes: [] },
      ],
    },
    { issuance, rotation },
  );
  expect(await generate(annotated)).toEqual(await generate(plain));
});
