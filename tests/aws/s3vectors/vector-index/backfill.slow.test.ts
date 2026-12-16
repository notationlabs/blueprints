import { expect, test } from "vitest";
import { AwsPreconditionError } from "../../../../blueprints/aws/s3vectors/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  client,
  failure,
  invalid,
  resources,
  settings,
  until,
} from "../helpers.ts";

const { bucket, index } = resources();
const keys = { textSearchConfigurations: [{ metadataKey: "title" }] };
const queryTexts = [{ metadataKey: "title", text: "orchard" }];

test(
  "Adding a text key to an empty index blocks text search, hybrid search and removal while BUILDING",
  { tags: ["cost"] },
  async () => {
    const { vectorBucketName } = await bucket();
    const { indexArn, indexName } = await index({
      vectorBucketName,
      ...settings,
    });
    const read = async () =>
      (await client.getIndex({ indexArn })).index.metadataConfiguration;
    expect(await read()).toBeUndefined();
    await client.updateMetadataConfiguration({
      vectorBucketName,
      indexName,
      add: keys,
    });
    // The build can finish between calls. Check the intermediate state before writing any data.
    const query = { indexArn, queryTexts, topK: 1 };
    const blocked =
      "One or more metadataKeys in queryTexts cannot be queried until their status is ACTIVE";
    const [observed, conflict] = await Promise.all([
      read(),
      failure(client.updateMetadataConfiguration({ indexArn, delete: keys })),
      invalid(client.queryVectors(query), blocked),
      invalid(
        client.queryVectors({ ...query, queryVector: { float32: [1, 0] } }),
        blocked,
      ),
    ]);
    expect(observed).toEqual({
      nonFilterableMetadataKeys: [],
      textSearchConfigurations: [{ metadataKey: "title", status: "BUILDING" }],
    });
    expectError(conflict, AwsPreconditionError, {
      code: "ConflictException",
      status: 409,
      message: "An index metadata configuration update is already in progress",
    });
  },
);

test(
  "Backfill makes vectors written before and after the update searchable once the key is ACTIVE",
  { tags: ["cost"], timeout: 20 * 60_000 },
  async () => {
    const { vectorBucketName } = await bucket();
    const { indexArn } = await index({ vectorBucketName, ...settings });
    const write = (key: string) =>
      client.putVectors({
        indexArn,
        vectors: [
          { key, data: { float32: [0, 1] }, metadata: { title: "orchard" } },
        ],
      });
    const status = async () =>
      (
        await client.getIndex({ indexArn })
      ).index.metadataConfiguration?.textSearchConfigurations?.find(
        (config) => config.metadataKey === "title",
      )?.status;
    await write("before");
    await client.updateMetadataConfiguration({ indexArn, add: keys });
    await write("after");
    await until(status, (s) => s === "ACTIVE", 19 * 60_000, 5000);
    const result = await client.queryVectors({ indexArn, queryTexts, topK: 2 });
    expect(result.vectors.map((v) => v.key).sort()).toEqual([
      "after",
      "before",
    ]);
  },
);
