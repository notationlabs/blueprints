import { expect, test } from "vitest";
import {
  client,
  indexSelector,
  invalidIndexSelectors,
  invalid,
  lengthBetween,
  name,
  oneOf,
  required,
  resources,
  settings,
} from "../helpers.ts";

const { bucket, index } = resources();
const tooManyKeys =
  "Total number of textSearchConfigurations exceeds the maximum allowed";

test("Removing and re-adding a text key changes its language without replacing other analyzers or non-filterable keys", async () => {
  const { vectorBucketName } = await bucket();
  const metadataConfiguration = {
    nonFilterableMetadataKeys: ["body", "raw"],
    textSearchConfigurations: [
      { metadataKey: "title" },
      { metadataKey: "body", language: "en" as const },
    ],
  };
  const { indexArn, indexName } = await index({
    ...settings,
    vectorBucketName,
    metadataConfiguration,
  });
  const read = async () => (await client.getIndex({ indexArn })).index;
  const initial = await read();
  const title = { metadataKey: "title", status: "ACTIVE" };
  expect(initial.metadataConfiguration?.textSearchConfigurations).toHaveLength(
    2,
  );
  expect(initial.metadataConfiguration?.textSearchConfigurations).toEqual(
    expect.arrayContaining([
      title,
      { metadataKey: "body", language: "en", status: "ACTIVE" },
    ]),
  );
  expect(
    initial.metadataConfiguration?.nonFilterableMetadataKeys?.slice().sort(),
  ).toEqual(["body", "raw"]);
  const changed = { metadataKey: "body", language: "fr" as const };
  const add = { textSearchConfigurations: [changed] };
  await invalid(
    client.updateMetadataConfiguration({ indexArn, add }),
    "A text search configuration already exists for the specified metadataKey",
  );
  expect(await read()).toEqual(initial);
  const names = { vectorBucketName, indexName };
  const removed = await client.updateMetadataConfiguration({
    ...names,
    delete: { textSearchConfigurations: [{ metadataKey: "body" }] },
  });
  expect(removed.indexArn).toBe(indexArn);
  expect(await read()).toEqual({
    ...initial,
    metadataConfiguration: {
      ...initial.metadataConfiguration,
      textSearchConfigurations: [title],
    },
  });
  const added = await client.updateMetadataConfiguration({ indexArn, add });
  expect(added.indexArn).toBe(indexArn);
  const now = await read();
  expect(now.metadataConfiguration?.textSearchConfigurations).toHaveLength(2);
  expect(now).toEqual({
    ...initial,
    metadataConfiguration: {
      ...initial.metadataConfiguration,
      textSearchConfigurations: expect.arrayContaining([
        title,
        { ...changed, status: expect.stringMatching(/^(BUILDING|ACTIVE)$/) },
      ]),
    },
  });
});

test("Deleting the last text configurations removes the metadata object when there are no non-filterable keys", async () => {
  const { vectorBucketName } = await bucket();
  const keys = {
    textSearchConfigurations: [
      { metadataKey: "caption" },
      { metadataKey: "title" },
    ],
  };
  const { indexArn } = await index({
    vectorBucketName,
    ...settings,
    metadataConfiguration: keys,
  });
  const read = async () =>
    (await client.getIndex({ indexArn })).index.metadataConfiguration;
  const initial = await read();
  expect(initial).toEqual({
    nonFilterableMetadataKeys: [],
    textSearchConfigurations: expect.arrayContaining(
      keys.textSearchConfigurations.map((config) => ({
        ...config,
        status: "ACTIVE",
      })),
    ),
  });
  for (const [second, message] of [
    [
      "title",
      "textSearchConfigurations must not configure the same metadataKey more than once",
    ],
    [
      "absent",
      "A text search configuration does not exist for the specified metadataKey",
    ],
  ] as const) {
    await invalid(
      client.updateMetadataConfiguration({
        indexArn,
        delete: {
          textSearchConfigurations: [
            { metadataKey: "title" },
            { metadataKey: second },
          ],
        },
      }),
      message,
    );
    expect(await read()).toEqual(initial);
  }
  await client.updateMetadataConfiguration({ indexArn, delete: keys });
  expect(await read()).toBeUndefined();
});

test("Text settings require distinct keys on create and add, reject status input and require a key on delete", async () => {
  const { vectorBucketName } = await bucket();
  const { indexArn } = await index({ vectorBucketName, ...settings });
  const key = { metadataKey: "title" };
  for (const create of [true, false]) {
    const apply = (textSearchConfigurations: unknown[]) =>
      create
        ? index({
            ...settings,
            vectorBucketName,
            indexName: name(),
            metadataConfiguration: { textSearchConfigurations },
          } as never)
        : client.updateMetadataConfiguration({
            indexArn,
            add: { textSearchConfigurations },
          } as never);
    const path =
      (create ? "metadataConfiguration" : "add") + "/textSearchConfigurations";
    await invalid(apply([{}]), required(path + "/0/metadataKey"));
    for (const metadataKey of ["", "a".repeat(64)])
      await invalid(
        apply([{ metadataKey }]),
        lengthBetween(path + "/0/metadataKey", 1, 63),
      );
    await invalid(
      apply([{ ...key, language: "xx" }]),
      oneOf(
        path + "/0/language",
        ...["en", "fr", "es", "pt", "it", "de", "nl", "zh", "ja", "ko"],
      ),
    );
    await invalid(
      apply([key, key]),
      "textSearchConfigurations must not configure the same metadataKey more than once",
    );
    await invalid(
      apply([{ ...key, status: "BUILDING" }]),
      "status is a read-only field and cannot be specified in the request",
    );
    await invalid(
      apply(Array.from({ length: 11 }, (_, i) => ({ metadataKey: "key" + i }))),
      create ? tooManyKeys : lengthBetween(path, 0, 10),
    );
  }
  await invalid(
    client.updateMetadataConfiguration({
      indexArn,
      delete: { textSearchConfigurations: [{}] },
    } as never),
    required("delete/textSearchConfigurations/0/metadataKey"),
  );
  expect(
    (await client.getIndex({ indexArn })).index.metadataConfiguration,
  ).toBeUndefined();
});

test("UpdateMetadataConfiguration requires an index and exactly one change and rejects removing an absent analyzer", async () => {
  const { vectorBucketName } = await bucket();
  const { indexArn } = await index({ vectorBucketName, ...settings });
  const change = { textSearchConfigurations: [{ metadataKey: "body" }] };
  const { indexName } = settings;
  for (const selector of invalidIndexSelectors(
    vectorBucketName,
    indexName,
    indexArn,
  )) {
    await invalid(
      client.updateMetadataConfiguration({ ...selector, add: change } as never),
      indexSelector,
    );
  }
  await invalid(
    client.updateMetadataConfiguration({
      indexArn,
      add: change,
      delete: change,
    } as never),
    "add and delete cannot both be specified",
  );
  for (const empty of [{}, { add: {} }, { delete: {} }]) {
    await invalid(
      client.updateMetadataConfiguration({ indexArn, ...empty } as never),
      "At least one metadata configuration change must be specified",
    );
  }
  await invalid(
    client.updateMetadataConfiguration({
      indexArn,
      add: { textSearchConfigurations: [] },
    }),
    "At least one metadata configuration change must be specified",
  );
  await invalid(
    client.updateMetadataConfiguration({
      indexArn,
      delete: { textSearchConfigurations: [] },
    }),
    lengthBetween("delete/textSearchConfigurations", 1, 10),
  );
  await invalid(
    client.updateMetadataConfiguration({ indexArn, delete: change }),
    "A text search configuration does not exist for the specified metadataKey",
  );
});

test("Ten text keys can be active together and adding an eleventh preserves all ten", async () => {
  const { vectorBucketName } = await bucket();
  const textSearchConfigurations = Array.from({ length: 10 }, (_, i) => ({
    metadataKey: "key" + i,
  }));
  const { indexArn } = await index({
    vectorBucketName,
    ...settings,
    metadataConfiguration: { textSearchConfigurations },
  });
  const read = async () =>
    (
      await client.getIndex({ indexArn })
    ).index.metadataConfiguration?.textSearchConfigurations?.sort((a, b) =>
      a.metadataKey.localeCompare(b.metadataKey),
    );
  const expected = textSearchConfigurations.map((key) => ({
    ...key,
    status: "ACTIVE",
  }));
  expect(await read()).toEqual(expected);
  await invalid(
    client.updateMetadataConfiguration({
      indexArn,
      add: { textSearchConfigurations: [{ metadataKey: "extra" }] },
    }),
    tooManyKeys,
  );
  expect(await read()).toEqual(expected);
});
