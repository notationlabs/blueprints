import { test } from "vitest";
import { CloudflareNotFoundError } from "../../../../blueprints/cloudflare/transport.ts";
import {
  account,
  create,
  deleted,
  expectError,
  failure,
  indexName,
  invalid,
  missing,
  mutation,
  vectorize,
} from "../helpers.ts";

test("all metadata operations distinguish an unknown parent index from a deleted parent", async () => {
  const at = { ...account, index_name: indexName() };
  const key = { ...at, propertyName: "category" };
  for (const error of [missing, deleted]) {
    if (error === deleted) {
      await create({ name: at.index_name });
      await vectorize.deleteIndex(at);
    }
    for (const invoke of [
      () => vectorize.createMetadataIndex({ ...key, indexType: "string" }),
      () => vectorize.listMetadataIndexes(at),
      () => vectorize.deleteMetadataIndex(key),
    ]) {
      expectError(await failure(invoke()), CloudflareNotFoundError, error);
    }
  }
});

test("create requires a property name and valid type and delete requires a property name", async () => {
  const { at } = await create();
  const prefix = "Failed to deserialize the JSON body into the target type: ";
  await invalid(
    vectorize.createMetadataIndex({ ...at, indexType: "number" } as never),
    "40026",
    prefix + "missing field `propertyName` at line 1 column {column}",
  );
  await invalid(
    vectorize.deleteMetadataIndex(at as never),
    "40026",
    prefix + "missing field `propertyName` at line 1 column {column}",
  );
  await invalid(
    vectorize.createMetadataIndex({ ...at, propertyName: "a" } as never),
    "40026",
    prefix + "missing field `indexType` at line 1 column {column}",
  );
  await invalid(
    vectorize.createMetadataIndex({
      ...at,
      propertyName: "a",
      indexType: "integer" as never,
    }),
    "40026",
    prefix +
      "indexType: unknown variant `integer`, expected one of `String`, `string`, `Number`, `num`, `number`, `Bool`, `Boolean`, `bool`, `boolean` at line 1 column {column}",
  );
  expectError(
    await failure(
      vectorize.deleteMetadataIndex({ ...at, propertyName: "absent" }),
    ),
    CloudflareNotFoundError,
    {
      code: "40005",
      status: 400,
      message: "metadata index with name=absent does not exist",
    },
  );
});

test("metadata property names reject empty or oversized keys, a leading dollar, quotes, edge dots and deep paths", async () => {
  const { at } = await create();
  const add = (propertyName: string) =>
    vectorize.createMetadataIndex({ ...at, propertyName, indexType: "string" });
  const remove = (propertyName: string) =>
    vectorize.deleteMetadataIndex({ ...at, propertyName });
  mutation(await add("a".repeat(510) + "é"));
  for (const name of ["", "a".repeat(513)]) {
    for (const operation of [add, remove]) {
      await invalid(
        operation(name),
        "40002",
        "invalid metadata index name; length in bytes must be > 0 and <= 512",
      );
    }
  }
  for (const [name, reason] of [
    ["$price", "cannot start with a $"],
    ['a"b', 'cannot contain " (the double-quote character)'],
    [".price", "cannot begin nor end with a dot"],
    ["price.", "cannot begin nor end with a dot"],
    [
      "a.b.c",
      "cannot contain more than one dot; metadata can be indexed with one level of nesting at most",
    ],
  ]) {
    await invalid(add(name), "40024", "invalid metadata index name; " + reason);
    expectError(await failure(remove(name)), CloudflareNotFoundError, {
      status: 400,
      code: "40005",
      message: `metadata index with name=${name} does not exist`,
    });
  }
});
