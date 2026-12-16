import { expect, test } from "vitest";
import { axis, create, mutation, vectorize } from "../helpers.ts";
import { expectLeftOut } from "../../../helpers.ts";

test("insert preserves existing vectors with changed or omitted fields while upsert replaces values, metadata and namespace", async () => {
  const { at, processed, polling } = await create();
  const a = {
    id: "a",
    values: axis(0),
    namespace: "red",
    metadata: { a: 1, keep: "old" },
  };
  const b = { ...a, id: "b", values: axis(1) };
  const c = { ...a, id: "c", namespace: "green" };
  const inserted = await vectorize.insertVectors({ ...at, body: [a, b, c] });
  const initial = await processed(mutation(inserted));
  expect(initial.vectorCount).toBe(3);
  const read = () => vectorize.getVectorsByIds({ ...at, ids: ["a", "b", "c"] });
  await expect.poll(read, polling()).toEqual(expect.arrayContaining([a, b, c]));

  const changed = {
    values: axis(2),
    namespace: "blue",
    metadata: { keep: "new" },
  };
  const same = await vectorize.insertVectors({ ...at, body: [a] });
  const duplicate = await vectorize.insertVectors({
    ...at,
    body: [
      { id: "a", ...changed },
      { id: "c", values: axis(3) },
    ],
  });
  const replacement = { id: "b", ...changed };
  const upserted = await vectorize.upsertVectors({
    ...at,
    body: [replacement],
  });
  const updates = [inserted, same, duplicate, upserted].map(mutation);
  expect(new Set(updates).size).toBe(4);
  const info = await processed(mutation(upserted));
  expect(info.vectorCount).toBe(3);
  await expect
    .poll(read, polling())
    .toEqual(expect.arrayContaining([a, replacement, c]));
  for (const [namespace, id] of [
    ["red", "a"],
    ["blue", "b"],
    ["green", "c"],
  ]) {
    await expect
      .poll(async () => {
        const result = await vectorize.queryVectors({
          ...at,
          namespace,
          vector: axis(2),
          returnValues: true,
        });
        return result.matches.map((m) => m.id);
      }, polling())
      .toEqual([id]);
  }
});

test("upsert creates new IDs and omitting namespace and metadata clears both on an existing ID", async () => {
  const { at, processed, polling } = await create();
  const original = {
    id: "original",
    values: axis(0),
    namespace: "shop",
    metadata: { item: { size: 3 }, active: true },
  };
  const first = await vectorize.upsertVectors({ ...at, body: [original] });
  await processed(mutation(first));
  const read = (ids: string[]) => vectorize.getVectorsByIds({ ...at, ids });
  await expect.poll(() => read([original.id]), polling()).toEqual([original]);

  const replacement = { id: original.id, values: axis(1) };
  const newRow = { id: "new", values: axis(2) };
  const second = await vectorize.upsertVectors({
    ...at,
    body: [replacement, newRow],
  });
  expect((await processed(mutation(second))).vectorCount).toBe(2);
  const ids = [newRow.id, original.id, "absent", newRow.id];
  await expect
    .poll(
      async () => (await read(ids)).sort((a, b) => a.id.localeCompare(b.id)),
      polling(),
    )
    .toEqual(
      [newRow, replacement].map((row) => ({
        ...row,
        namespace: null,
        metadata: null,
      })),
    );
  await expect
    .poll(
      () =>
        vectorize.queryVectors({
          ...at,
          vectorId: original.id,
          returnMetadata: "all",
          returnValues: true,
        }),
      polling(),
    )
    .toEqual({
      count: 2,
      matches: [
        { ...replacement, score: 1 },
        { ...newRow, score: 0 },
      ],
    });
  expect(
    await vectorize.queryVectors({
      ...at,
      vector: axis(1),
      namespace: "shop",
    }),
  ).toEqual({ count: 0, matches: [] });
});

test("a list cursor keeps the original IDs across a batch delete and a fresh list reflects the deletion", async () => {
  const { at, processed, polling } = await create();
  const rows = ["a", "b", "c"].map((id, i) => ({ id, values: axis(i) }));
  const inserted = await vectorize.insertVectors({ ...at, body: rows });
  expect((await processed(mutation(inserted))).vectorCount).toBe(3);
  await expect
    .poll(() => vectorize.listVectors({ ...at, count: 0 }), polling())
    .toEqual({
      count: 0,
      totalCount: 3,
      isTruncated: false,
      vectors: [],
    });
  const first = await vectorize.listVectors({ ...at, count: 1 });
  expect(first).toEqual({
    count: 1,
    totalCount: 3,
    isTruncated: true,
    vectors: [{ id: expect.any(String) }],
    nextCursor: expect.any(String),
    cursorExpirationTimestamp: expect.any(String),
  });
  expect(Date.parse(first.cursorExpirationTimestamp!)).toBeGreaterThan(
    Date.now(),
  );
  const kept = first.vectors[0].id;
  const others = rows.map((v) => v.id).filter((id) => id !== kept);
  const removed = await vectorize.deleteVectorsByIds({
    ...at,
    ids: [...others, "absent", others[0]],
  });
  const info = await processed(mutation(removed));
  expect(info.vectorCount).toBe(1);
  const next = await vectorize.listVectors({
    ...at,
    cursor: first.nextCursor,
    count: 10,
  });
  expect(next).toEqual({
    count: 2,
    totalCount: 3,
    isTruncated: false,
    vectors: expect.arrayContaining(others.map((id) => ({ id }))),
  });
  const reads: unknown[] = [];
  const record = async <T>(call: Promise<T>) => {
    const answer = await call;
    reads.push(answer);
    return answer;
  };
  await expect
    .poll(() => record(vectorize.listVectors(at)), polling())
    .toEqual({
      count: 1,
      totalCount: 1,
      isTruncated: false,
      vectors: [{ id: kept }],
    });
  await expect
    .poll(async () => {
      const read = await record(
        vectorize.getVectorsByIds({ ...at, ids: [...others, kept] }),
      );
      return read.map((row) => row.id);
    }, polling())
    .toEqual([kept]);
  await expect
    .poll(async () => {
      const query = await record(
        vectorize.queryVectors({ ...at, vector: axis(0) }),
      );
      return query.matches.map((m) => m.id);
    }, polling())
    .toEqual([kept]);
  const upserted = await vectorize.upsertVectors({
    ...at,
    body: [rows.find((r) => r.id === kept)!],
  });
  mutation(upserted);
  expectLeftOut({ inserted, upserted, removed, first, next, reads }, at);
});
