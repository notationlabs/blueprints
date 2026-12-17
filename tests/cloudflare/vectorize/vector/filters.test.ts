import { expect, test } from "vitest";
import { axis, create, invalid, mutation, vectorize } from "../helpers.ts";

test("filters compare indexed strings, numbers, booleans and nested properties, and negative filters match vectors without the property", async () => {
  const { at, processed, polling } = await create();
  let last = "";
  for (const [propertyName, indexType] of [
    ["name", "string"],
    ["price", "number"],
    ["active", "boolean"],
    ["item.size", "string"],
  ] as const) {
    const created = await vectorize.createMetadataIndex({
      ...at,
      propertyName,
      indexType,
    });
    last = mutation(created);
  }
  await processed(last);
  await expect
    .poll(
      async () =>
        (await vectorize.listMetadataIndexes(at)).metadataIndexes.length,
      polling(),
    )
    .toBe(4);

  const metadata = {
    a: { name: "hbo", price: 1, active: true, item: { size: "s" } },
    b: { name: "net", price: 2, active: false, item: { size: "m" } },
    c: { name: "netflix", price: 3 },
    d: { name: null, price: "2" },
    e: undefined,
  };
  const body = Object.entries(metadata).map(([id, metadata], i) => ({
    id,
    values: axis(i),
    metadata,
  }));
  const inserted = await vectorize.insertVectors({ ...at, body });
  await processed(mutation(inserted));

  const query = (filter: Record<string, unknown>) =>
    vectorize.queryVectors({ ...at, vector: axis(0), filter });
  const ids = async (filter: Record<string, unknown>) =>
    (await query(filter)).matches
      .map((match) => match.id)
      .sort()
      .join("");
  for (const [filter, expected] of [
    [{ name: "net" }, "b"],
    [{ name: { $ne: "net" } }, "acde"],
    [{ name: { $in: ["hbo", "netflix"] } }, "ac"],
    [{ name: { $nin: ["hbo", "netflix"] } }, "bde"],
    [{ name: { $gte: "net", $lt: "neu" } }, "bc"],
    [{ name: null }, ""],
    [{ name: { $ne: null } }, "abcde"],
    [{ price: { $gt: 1, $lt: 3 } }, "bd"],
    [{ price: { $gte: 2 } }, "bcd"],
    [{ price: { $lte: 2 } }, "abd"],
    [{ price: "2" }, "bd"],
    // Cloudflare ignores $ne here. Otherwise it would exclude c.
    [{ price: { $gt: 1, $ne: 3 } }, "bcd"],
    [{ active: false }, "b"],
    [{ active: { $ne: true } }, "bcde"],
    [{ "item.size": "m" }, "b"],
    [{ name: "net", price: 2 }, "b"],
    [{ name: "net", price: 1 }, ""],
    [{ unindexed: { $ne: 1 } }, "abcde"],
  ] as const) {
    await expect
      .poll(() => ids(filter), {
        ...polling(),
        message: JSON.stringify(filter),
      })
      .toBe(expected);
  }
  await invalid(
    query({ item: { size: "m" } }),
    "40030",
    "Empty metadata filter supplied",
  );
  await invalid(
    query({ active: { $gt: false } }),
    "40033",
    "Invalid metadata filter: booleans are not allowed with $lt, $lte, $gt, and $gte clauses",
  );
});
