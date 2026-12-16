import { expect, test } from "vitest";
import { CloudflareInvalidInputError } from "../../../../blueprints/cloudflare/transport.ts";
import {
  axis,
  create,
  expectError,
  failure,
  invalid,
  mutation,
  vectorize,
} from "../helpers.ts";

test("insert and upsert validate each vector's ID, dimensions, namespace and metadata", async () => {
  const { at, processed, polling } = await create();
  const valid = { id: "sample", values: axis(0) };
  let sequence = 0;
  for (const write of [vectorize.insertVectors, vectorize.upsertVectors]) {
    const send = (
      changes: Partial<typeof valid> & {
        namespace?: string;
        metadata?: Record<string, unknown>;
      },
    ) => {
      const id = "first-" + sequence++;
      return write({
        ...at,
        body: [
          { id, values: axis(1) },
          { ...valid, ...changes },
        ],
      });
    };
    await invalid(
      send({ id: "" }),
      "40014",
      "vector id is required when adding a vector; vector index=1 is lacking an id",
    );
    await invalid(
      send({ id: "a".repeat(63) + "é" }),
      "40008",
      "id too long; max is 64 bytes, got 65 bytes",
    );
    await invalid(
      send({ values: [1, 2] }),
      "40012",
      'invalid vector for id="sample", expected 32 dimensions, and got 2 dimensions;',
    );
    await invalid(
      send({ namespace: "a".repeat(63) + "é" }),
      "40013",
      'namespace too long for vector id="sample"; max is 64 bytes, got 65 bytes',
    );
    await invalid(
      send({ metadata: { huge: "x".repeat(10240) } }),
      "40016",
      'oversized metadata for vector id="sample"; the compact JSON representation of the metadata must not exceed 10240 bytes, got 10251 bytes',
    );
    for (const key of ["", "$first", "a.b", 'a"b', "x".repeat(513)]) {
      await invalid(
        send({ metadata: { [key]: 1 } }),
        "40018",
        'invalid metadata for vector id="sample"; object keys cannot be empty, start with $, contain . or ", and must be under the max length of 512 bytes',
      );
    }
    await invalid(
      write({ ...at, body: [valid], "unparsable-behavior": "skip" as never }),
      "40048",
      "Invalid Query Parameter",
    );
  }
  // Check the valid first rows only after a later write has taken effect.
  const key = "k".repeat(510) + "é";
  const metadata = { [key]: "x".repeat(10240 - 512 - 7) };
  expect(Buffer.byteLength(JSON.stringify(metadata))).toBe(10240);
  const last = { id: "last", values: axis(2), metadata };
  const accepted = await vectorize.insertVectors({ ...at, body: [last] });
  expect((await processed(mutation(accepted))).vectorCount).toBe(1);
  await expect
    .poll(() => vectorize.getVectorsByIds({ ...at, ids: [last.id] }), polling())
    .toEqual([{ ...last, namespace: null }]);
  expect((await vectorize.listVectors(at)).vectors).toEqual([{ id: last.id }]);
});

test("get and delete require ids, allow empty lists and accept a missing vector ID", async () => {
  const { at } = await create();
  for (const call of [
    vectorize.getVectorsByIds,
    vectorize.deleteVectorsByIds,
  ]) {
    await invalid(
      call(at as never),
      "40026",
      "Failed to deserialize the JSON body into the target type: missing field `ids` at line 1 column 2",
    );
  }
  for (const ids of [[], ["absent"]]) {
    expect(await vectorize.getVectorsByIds({ ...at, ids })).toEqual([]);
  }
  expect(await vectorize.deleteVectorsByIds({ ...at, ids: [] })).toEqual({
    mutationId: null,
  });
  mutation(await vectorize.deleteVectorsByIds({ ...at, ids: ["absent"] }));
});

test("an empty list has no cursor and list rejects invalid cursors and counts above 1000", async () => {
  const { at } = await create();
  const empty = { count: 0, totalCount: 0, isTruncated: false, vectors: [] };
  expect(await vectorize.listVectors({ ...at, count: 1000 })).toEqual(empty);
  for (const [count, reason] of [
    [-1, "invalid digit found in string"],
    [1.5, "invalid digit found in string"],
    ["abc" as never, "invalid digit found in string"],
    [2 ** 32, "number too large to fit in target type"],
  ] as const) {
    const error = await failure(vectorize.listVectors({ ...at, count }));
    expectError(error, CloudflareInvalidInputError, {
      status: 400,
      message: "Failed to deserialize query string: " + reason,
    });
    expect(error.body).toBe(error.message);
  }
  await invalid(
    vectorize.listVectors({ ...at, count: 1001 }),
    "40051",
    "List vectors count parameter is too large; max is 1000",
  );
  await invalid(
    vectorize.listVectors({ ...at, cursor: "invalid" }),
    "40050",
    "List vectors cursor is invalid",
  );
});

test("query validates the search input, filter and topK limits for each projection", async () => {
  const { at } = await create();
  const query = { ...at, vector: axis(0) };
  await invalid(
    vectorize.queryVectors(at as never),
    "40028",
    "Neither vector nor vectorId was specified",
  );
  await invalid(
    vectorize.queryVectors({ ...at, vector: [1] }),
    "40006",
    "invalid query vector, expected 32 dimensions, and got 1 dimensions",
  );
  await invalid(
    vectorize.queryVectors({ ...at, vector: [], vectorId: "missing" }),
    "40006",
    "invalid query vector, expected 32 dimensions, and got 0 dimensions",
  );
  const oversized = "x".repeat(65);
  for (const input of [
    { vectorId: oversized },
    { vector: query.vector, namespace: oversized },
  ]) {
    expect(await vectorize.queryVectors({ ...at, ...input })).toEqual({
      count: 0,
      matches: [],
    });
  }
  await invalid(
    vectorize.queryVectors({ ...query, topK: 101 }),
    "40011",
    "max top K is 100, got 101",
  );
  for (const [topK, reason] of [
    [-1, "invalid value: integer `-1`"],
    [1.5, "invalid type: floating point `1.5`"],
  ] as const) {
    await invalid(
      vectorize.queryVectors({ ...query, topK }),
      "40026",
      `Failed to deserialize the JSON body into the target type: topK: ${reason}, expected u32 at line 1 column {column}`,
    );
  }
  for (const projection of [
    { returnValues: true },
    { returnMetadata: "all" as const },
  ]) {
    await invalid(
      vectorize.queryVectors({ ...query, ...projection, topK: 51 }),
      "40025",
      "with returnValues=true or returnMetadata=all, max top K is 50, but got 51; for a top K up to 100, retry with returnValues=false and returnMetadata=indexed",
    );
    expect(
      await vectorize.queryVectors({ ...query, ...projection, topK: 50 }),
    ).toEqual({ count: 0, matches: [] });
  }
  for (const returnMetadata of ["none", "indexed"] as const) {
    expect(
      await vectorize.queryVectors({ ...query, topK: 100, returnMetadata }),
    ).toEqual({ count: 0, matches: [] });
  }
  await invalid(
    vectorize.queryVectors({ ...query, returnMetadata: true as never }),
    "40026",
    "Failed to parse the request body as JSON: returnMetadata: expected value at line 1 column {column}",
  );
  await invalid(
    vectorize.queryVectors({
      ...query,
      filter: { label: { $invalid: "not an operator" } },
    }),
    "40030",
    "Empty metadata filter supplied",
  );
  const price = "x".repeat(2036);
  expect(Buffer.byteLength(JSON.stringify({ price }))).toBe(2048);
  expect(await vectorize.queryVectors({ ...query, filter: { price } })).toEqual(
    {
      count: 0,
      matches: [],
    },
  );
  await invalid(
    vectorize.queryVectors({ ...query, filter: { price: price + "x" } }),
    "40001",
    "invalid metadata filters: the compact JSON representation of the filter must not exceed 2048 bytes",
  );
});
