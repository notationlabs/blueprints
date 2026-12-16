import { expect, test } from "vitest";
import { axis, create, invalid, mutation, vectorize } from "../helpers.ts";

test("insert and upsert accept 5000 NDJSON rows and reject 5001 even for a repeated ID", async () => {
  const { at } = await create();
  for (const write of [vectorize.insertVectors, vectorize.upsertVectors]) {
    const row = { id: "same", values: axis(0) };
    const body = Array.from({ length: 5000 }, () => row);
    mutation(await write({ ...at, body }));
    await invalid(
      write({ ...at, body: [...body, row] }),
      "40020",
      "too many vectors in request; max is 5000, got 5001",
    );
  }
});

test("get accepts 20 distinct IDs, delete accepts 100 and both reject an oversized ID", async () => {
  const { at, processed, polling } = await create();
  const kept = { id: "keep", values: axis(0) };
  mutation(await vectorize.insertVectors({ ...at, body: [kept] }));
  for (const [call, max] of [
    [vectorize.getVectorsByIds, 20],
    [vectorize.deleteVectorsByIds, 100],
  ] as const) {
    const ids = Array.from({ length: max }, (_, i) => "absent-" + i);
    for (const batch of [ids, [...ids, ids[0]]]) {
      const request = { ...at, ids: batch };
      if (call === vectorize.getVectorsByIds) {
        expect(await call(request)).toEqual([]);
      } else {
        mutation(await vectorize.deleteVectorsByIds(request));
      }
    }
    await invalid(
      call({ ...at, ids: [kept.id, ...ids] }),
      "40007",
      `too many ids in payload; max id count is ${max}, got ${max + 1}`,
    );
    await invalid(
      call({ ...at, ids: [kept.id, "x".repeat(65)] }),
      "40008",
      "id too long; max is 64 bytes, got 65 bytes",
    );
  }
  const last = { id: "last", values: axis(1) };
  const inserted = await vectorize.insertVectors({ ...at, body: [last] });
  expect((await processed(mutation(inserted))).vectorCount).toBe(2);
  await expect
    .poll(
      () => vectorize.getVectorsByIds({ ...at, ids: [kept.id, last.id] }),
      polling(),
    )
    .toEqual(
      expect.arrayContaining(
        [kept, last].map((row) => ({
          ...row,
          namespace: null,
          metadata: null,
        })),
      ),
    );
});
