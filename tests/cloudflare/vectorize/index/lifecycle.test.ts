import { expect, test } from "vitest";
import {
  call,
  CloudflareAlreadyExistsError,
  CloudflareNotFoundError,
} from "../../../../blueprints/cloudflare/transport.ts";
import { expectLeftOut } from "../../../helpers.ts";
import {
  account,
  config,
  create,
  deleted,
  expectError,
  failure,
  indexName,
  missing,
  vectorize,
} from "../helpers.ts";

test("create, get and list agree on an index with a trimmed description and info omits progress before any mutation", async () => {
  const { at, result, request } = await create({
    description: "  test index  ",
  });
  expect(result).toEqual({
    name: request.name,
    description: "test index",
    config,
    created_on: expect.any(String),
    modified_on: expect.any(String),
  });
  expect(Date.parse(result.created_on)).toBeGreaterThan(0);
  expect(Date.parse(result.modified_on)).toBeGreaterThan(0);
  const found = await vectorize.getIndex(at);
  const listed = await vectorize.listIndexes(account);
  const info = await vectorize.getIndexInfo(at);
  expect(found).toEqual(result);
  expect(listed.filter((entry) => entry.name === request.name)).toEqual([
    result,
  ]);
  expect(info).toEqual({ dimensions: config.dimensions, vectorCount: 0 });
  const removed = await vectorize.deleteIndex(at);
  expect(removed).toBeNull();
  expectLeftOut({ result, found, listed, info, removed }, account);
});

test("an existing index name conflicts with both identical and changed input without replacing the index", async () => {
  const { at, request, result } = await create();
  expect(result.description).toBe("");
  for (const input of [
    request,
    {
      ...request,
      description: "changed",
      config: { dimensions: 64, metric: "euclidean" as const },
    },
  ]) {
    expectError(
      await failure(vectorize.createIndex(input)),
      CloudflareAlreadyExistsError,
      {
        status: 409,
        code: "3002",
        message: `vectorize.index.duplicate_name - Index name "${at.index_name}"`,
      },
    );
    expect(await vectorize.getIndex(at)).toEqual(result);
  }
  const listed = await vectorize.listIndexes(account);
  expect(listed.filter((entry) => entry.name === request.name)).toEqual([
    result,
  ]);
});

test("the API refuses PUT and PATCH on an index and the description stays the same", async () => {
  const { at, result } = await create({ description: "first" });
  // The API model documents PUT for V1 indexes only.
  for (const root of ["vectorize/v2/indexes", "vectorize/indexes"]) {
    for (const method of ["PUT", "PATCH"]) {
      const request = call(
        `${method} /accounts/{account_id}/${root}/{index_name}`,
        { path: at, body: { description: "second" } },
        { requestTimeout: 20_000 },
      );
      expect((await failure(request)).status, `${method} ${root}`).toBe(405);
    }
  }
  expect(await vectorize.getIndex(at)).toEqual(result);
});

test("get, info and delete distinguish an unknown name from a deleted name and a new index can reuse the name", async () => {
  const at = { ...account, index_name: indexName() };
  for (const call of [
    vectorize.getIndex,
    vectorize.getIndexInfo,
    vectorize.deleteIndex,
  ]) {
    expectError(await failure(call(at)), CloudflareNotFoundError, missing);
  }
  const { result } = await create({ name: at.index_name });
  expect(await vectorize.deleteIndex(at)).toBeNull();
  for (const call of [
    vectorize.getIndex,
    vectorize.getIndexInfo,
    vectorize.deleteIndex,
  ]) {
    expectError(await failure(call(at)), CloudflareNotFoundError, deleted);
  }
  expect(
    (await vectorize.listIndexes(account)).some(
      (x) => x.name === at.index_name,
    ),
  ).toBe(false);

  const next = { dimensions: 64, metric: "dot-product" } as const;
  const recreated = await vectorize.createIndex({
    ...account,
    name: at.index_name,
    config: next,
  });
  expect(recreated.created_on).not.toBe(result.created_on);
  expect(recreated.config).toEqual(next);
  expect(await vectorize.getIndex(at)).toEqual(recreated);
});
