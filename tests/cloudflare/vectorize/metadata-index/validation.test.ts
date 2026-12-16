import { matchError } from "@notation/blueprints-core";
import { expect, test } from "vitest";
import {
  CloudflareInvalidInputError,
  CloudflareNotFoundError,
} from "../../../../blueprints/cloudflare/transport.ts";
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

test("metadata create and delete reject numeric property names and unpaired surrogates", async () => {
  const { at } = await create();
  const add = (propertyName: string) =>
    vectorize.createMetadataIndex({ ...at, propertyName, indexType: "number" });
  const remove = (propertyName: string) =>
    vectorize.deleteMetadataIndex({ ...at, propertyName });
  const parseError = async (
    request: Promise<unknown>,
    field: "propertyName" | "indexType",
  ) => {
    const error = await failure(request);
    const message = `Failed to parse the request body as JSON: ${field}: {reason} at line 1 column {column}`;
    expectError(error, CloudflareInvalidInputError, {
      status: 400,
      code: "40026",
      message,
    });
    expect(matchError(error)?.message).toBe(message);
  };
  mutation(await add("price\ud83d\ude00"));
  for (const operation of [add, remove]) {
    await invalid(
      operation(42 as never),
      "40026",
      "Failed to deserialize the JSON body into the target type: propertyName: invalid type: integer `42`, expected a string at line 1 column {column}",
    );
  }
  // JSON.stringify escapes the unpaired code unit. Cloudflare rejects it
  // when parsing JSON, before it checks the metadata type.
  for (const surrogate of ["\ud800", "\udc00"]) {
    for (const operation of [add, remove]) {
      await parseError(operation("price" + surrogate), "propertyName");
    }
    await parseError(
      vectorize.createMetadataIndex({
        ...at,
        propertyName: "price",
        indexType: ("number" + surrogate) as never,
      }),
      "indexType",
    );
  }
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
