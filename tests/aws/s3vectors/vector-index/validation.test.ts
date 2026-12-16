import { expect, test } from "vitest";
import {
  client,
  invalid,
  name,
  required,
  resources,
  settings,
} from "../helpers.ts";

const { bucket, index } = resources();

test("CreateIndex requires name, data type, dimension and distance metric and checks the supported values", async () => {
  const { vectorBucketName } = await bucket();
  const input = { vectorBucketName, ...settings };
  for (const key of ["indexName", "dataType", "dimension", "distanceMetric"]) {
    await invalid(
      index({ ...input, [key]: undefined } as never),
      required(key),
    );
  }
  for (const change of [
    { dataType: "float64" },
    { distanceMetric: "dotProduct" },
    { dimension: 0 },
    { dimension: 4097 },
  ]) {
    await invalid(index({ ...input, ...change } as never));
  }
  for (const dimension of [1, 4096]) {
    const { indexArn } = await index({
      ...input,
      indexName: name(),
      dimension,
      distanceMetric: "euclidean",
    });
    expect((await client.getIndex({ indexArn })).index).toMatchObject({
      dimension,
      distanceMetric: "euclidean",
      dataType: "float32",
    });
  }
});

test("Index names reject uppercase, adjacent periods, trailing hyphens and lengths outside 3 to 63", async () => {
  const { vectorBucketName } = await bucket();
  const create = (indexName: string) =>
    index({ vectorBucketName, ...settings, indexName });
  for (const value of ["Uppercase", "two..dots", "end-"])
    await invalid(create(value), "Invalid index name");
  for (const value of ["ab", "a".repeat(64)]) {
    await invalid(
      create(value),
      "1 validation error detected. Value with length {length} at '/indexName' failed to satisfy constraint: Member must have length between 3 and 63, inclusive",
    );
  }
  for (const value of ["a.b", "x".repeat(63)]) {
    const { indexArn } = await create(value);
    expect((await client.getIndex({ indexArn })).index.indexName).toBe(value);
  }
});

test("Index encryption accepts an empty object and requires a key ARN only with aws:kms", async () => {
  const { vectorBucketName } = await bucket();
  const create = (
    encryptionConfiguration: Parameters<
      typeof client.createIndex
    >[0]["encryptionConfiguration"],
  ) =>
    index({
      vectorBucketName,
      ...settings,
      indexName: name(),
      encryptionConfiguration,
    });
  const { indexArn } = await create({});
  expect(
    (await client.getIndex({ indexArn })).index.encryptionConfiguration,
  ).toEqual({ sseType: "AES256" });
  const kmsKeyArn =
    "arn:aws:kms:eu-west-2:111122223333:key/00000000-0000-4000-8000-000000000001";
  for (const encryptionConfiguration of [
    { kmsKeyArn },
    { sseType: "AES256" as const, kmsKeyArn },
  ]) {
    await invalid(
      create(encryptionConfiguration as never),
      "kmsKeyArn must not be specified when sseType is AES256.",
    );
  }
  await invalid(
    create({ sseType: "aws:kms" } as never),
    "kmsKeyArn must be specified when sseType is set to aws:kms",
  );
  await invalid(
    create({ sseType: "aws:kms", kmsKeyArn: "alias/test" }),
    "1 validation error detected. Value at '/encryptionConfiguration/kmsKeyArn' failed to satisfy constraint: Member must satisfy regular expression pattern: {pattern}",
  );
});

test("Empty metadata settings disappear, and non-filterable keys must be distinct and within the key and count limits", async () => {
  const { vectorBucketName } = await bucket();
  const create = (metadataConfiguration: {
    nonFilterableMetadataKeys?: string[];
  }) =>
    index({
      ...settings,
      vectorBucketName,
      indexName: name(),
      metadataConfiguration,
    });
  for (const config of [{}, { nonFilterableMetadataKeys: [] }]) {
    const { indexArn } = await create(config);
    expect(
      (await client.getIndex({ indexArn })).index.metadataConfiguration,
    ).toBeUndefined();
  }
  const keys = Array.from({ length: 10 }, (_, n) => String(n).repeat(63));
  const { indexArn } = await create({ nonFilterableMetadataKeys: keys });
  const stored = (await client.getIndex({ indexArn })).index
    .metadataConfiguration;
  expect(stored?.nonFilterableMetadataKeys?.sort()).toEqual(keys);
  expect(stored?.textSearchConfigurations).toEqual([]);
  await invalid(
    create({ nonFilterableMetadataKeys: ["a", "a"] }),
    "metadataConfiguration must not contain duplicate keys",
  );
  for (const bad of [[""], ["a".repeat(64)], [...keys, "extra"]])
    await invalid(create({ nonFilterableMetadataKeys: bad }));
});
