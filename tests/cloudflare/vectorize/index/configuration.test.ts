import { expect, test } from "vitest";
import { CloudflareNotFoundError } from "../../../../blueprints/cloudflare/transport.ts";
import {
  account,
  config,
  create,
  expectError,
  failure,
  indexName,
  invalid,
  missing,
  vectorize,
} from "../helpers.ts";

test("each preset reads back with its dimensions and cosine metric and a preset overrides conflicting settings", async () => {
  const presets = [
    ["@cf/baai/bge-small-en-v1.5", 384],
    ["@cf/baai/bge-base-en-v1.5", 768],
    ["@cf/baai/bge-large-en-v1.5", 1024],
    ["openai/text-embedding-ada-002", 1536],
    ["cohere/embed-multilingual-v2.0", 768],
  ] as const;
  const created = [];
  for (const [preset, dimensions] of presets) {
    const { result, at } = await create({ config: { preset } });
    expect(result.config).toEqual({ preset, dimensions, metric: "cosine" });
    expect(await vectorize.getIndex(at)).toEqual(result);
    expect((await vectorize.getIndexInfo(at)).dimensions).toBe(dimensions);
    created.push(result);
  }
  const { result, at } = await create({
    config: { dimensions: 32, metric: "dot-product", preset: presets[0][0] },
  });
  expect(result.config).toEqual(created[0].config);
  expect(await vectorize.getIndex(at)).toEqual(result);
  expect(await vectorize.listIndexes(account)).toEqual(
    expect.arrayContaining([...created, result]),
  );
});

test("without a preset create requires config, dimensions and a valid metric, and rejects an unknown preset", async () => {
  for (const [input, reason] of [
    [undefined, "Config must be provided"],
    [{}, "Config must be provided"],
    [{ metric: "cosine" }, "Dimensions must be a positive integer"],
    [{ dimensions: 32 }, 'Unknown metric ""'],
    [{ ...config, metric: "l1" }, 'Unknown metric "l1"'],
    [{ preset: "invalid" }, 'Unknown preset "invalid"'],
  ] as const) {
    await invalid(
      create({ config: input as never }),
      "3003",
      "vectorize.index.invalid_config - " + reason,
    );
  }
});

test("32, 36 and 1536 dimensions work, 31 and 1537 are out of range and 33, 34 and 1532 are unsupported inside the range", async () => {
  for (const dimensions of [32, 36, 1536]) {
    const { at } = await create({
      config: { dimensions, metric: "euclidean" },
    });
    expect((await vectorize.getIndex(at)).config).toEqual({
      dimensions,
      metric: "euclidean",
    });
  }
  for (const dimensions of [31, 1537]) {
    await invalid(
      create({ config: { ...config, dimensions } }),
      "3003",
      "vectorize.index.invalid_config - Dimensions must be in range: [32, 1536]",
    );
  }
  for (const dimensions of [33, 34, 1532]) {
    await invalid(
      create({ config: { ...config, dimensions } }),
      "3003",
      `vectorize.index.invalid_config - For an optimal trained index, vector dimensions ${dimensions} is not supported`,
    );
  }
});

test("an index name accepts an interior underscore and 64 bytes but rejects omission, uppercase, a period, a leading digit, a final hyphen, a single character and 65 bytes", async () => {
  const valid = indexName().replace("-", "_").padEnd(64, "a");
  const { at } = await create({ name: valid });
  expect((await vectorize.getIndex(at)).name).toBe(valid);
  for (const name of [
    undefined,
    indexName().toUpperCase(),
    indexName().replace("-", "."),
    "1" + indexName(),
    indexName() + "-",
    "q",
    indexName().padEnd(65, "a"),
  ]) {
    const suffix = name?.length === 65 ? " too long" : "";
    await invalid(
      create({ name: name as never }),
      "3001",
      `vectorize.index.invalid_name - Index name "${name ?? ""}"${suffix}`,
    );
  }
});

test("get, info and delete treat names that create rejects as missing", async () => {
  for (const name of [
    indexName().toUpperCase(),
    indexName() + "-",
    indexName().padEnd(65, "a"),
  ]) {
    const at = { ...account, index_name: name };
    for (const call of [
      vectorize.getIndex,
      vectorize.getIndexInfo,
      vectorize.deleteIndex,
    ]) {
      expectError(await failure(call(at)), CloudflareNotFoundError, missing);
    }
  }
});
