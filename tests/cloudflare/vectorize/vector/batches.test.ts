import { expect, test } from "vitest";
import { axis, create, invalid, mutation, vectorize } from "../helpers.ts";

test("insert and upsert refuse malformed rows by default, discard skips them, and empty batches have a null mutation ID", async () => {
  const { at, processed, polling } = await create();
  const empty = { mutationId: null };
  const expected: { id: string; values: number[] }[] = [];
  const rejectedIds: string[] = [];
  const mutations = [];
  for (const [operation, write] of [
    ["insert", vectorize.insertVectors],
    ["upsert", vectorize.upsertVectors],
  ] as const) {
    const malformed = { values: axis(1) } as never;
    const noValues = { id: "no-values" } as never;
    const error =
      "failed to parse " +
      operation +
      " vectors request in ndjson format: line Some({line}) was not expected format";
    for (const row of [malformed, noValues]) {
      await invalid(
        write({ ...at, body: [row] }),
        "40023",
        error.replace("{line}", "0"),
      );
    }
    for (const behavior of [undefined, "error"] as const) {
      const id = operation + "-" + (behavior ?? "default");
      rejectedIds.push(id);
      await invalid(
        write({
          ...at,
          body: [{ id, values: axis(0) }, malformed],
          "unparsable-behavior": behavior,
        }),
        "40023",
        error.replace("{line}", "1"),
      );
    }
    expect(await write({ ...at, body: [] })).toEqual(empty);
    expect(
      await write({
        ...at,
        body: [malformed],
        "unparsable-behavior": "discard",
      }),
    ).toEqual(empty);
    const rows = [0, 1].map((i) => ({
      id: operation + "-" + i,
      values: axis(i),
    }));
    expected.push(...rows);
    const accepted = await write({
      ...at,
      body: [rows[0], malformed, rows[1]],
      "unparsable-behavior": "discard",
    });
    mutations.push(mutation(accepted));
  }
  const info = await processed(mutations.at(-1)!);
  expect(info.vectorCount).toBe(expected.length);
  const ids = expected.map((row) => row.id);
  const listed = await vectorize.listVectors(at);
  expect(listed.vectors.map((row) => row.id).sort()).toEqual(ids);
  await expect
    .poll(async () => {
      const result = await vectorize.getVectorsByIds({
        ...at,
        ids: [...rejectedIds, ...ids],
      });
      return result.sort((a, b) => a.id.localeCompare(b.id));
    }, polling())
    .toEqual(
      expected.map((row) => ({ ...row, metadata: null, namespace: null })),
    );
});
