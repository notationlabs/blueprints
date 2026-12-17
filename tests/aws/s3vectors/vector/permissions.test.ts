import { expect, test } from "vitest";
import { AwsPermissionError } from "../../../../blueprints/aws/s3vectors/index.ts";
import { expectError } from "../../../helpers.ts";
import { client, resources, settings, until } from "../helpers.ts";

const { bucket, index } = resources();

test(
  "Denying GetVectors still allows key listings and distances but blocks data, metadata, filters and text queries",
  { tags: ["cost"] },
  async () => {
    const { vectorBucketName, vectorBucketArn } = await bucket();
    const { indexArn } = await index({
      ...settings,
      vectorBucketName,
      metadataConfiguration: {
        textSearchConfigurations: [{ metadataKey: "title" }],
      },
    });
    const key = "book";
    const data = { float32: [1, 0] };
    const metadata = { title: "orchard" };
    await client.putVectors({ indexArn, vectors: [{ key, data, metadata }] });
    const read = () => client.getVectors({ indexArn, keys: [key] });
    const input = { indexArn, queryVector: data, topK: 1 };
    const restricted = [
      () => client.listVectors({ indexArn, returnData: true }),
      () => client.listVectors({ indexArn, returnMetadata: true }),
      () => client.queryVectors({ ...input, returnMetadata: true }),
      () => client.queryVectors({ ...input, filter: metadata }),
      () =>
        client.queryVectors({
          indexArn,
          topK: 1,
          queryTexts: [{ metadataKey: "title", text: "orchard" }],
        }),
    ];
    for (const call of restricted)
      expect((await call()).vectors).toHaveLength(1);
    const policy = JSON.stringify({
      Version: "2012-10-17",
      Statement: [
        {
          Effect: "Deny",
          Principal: "*",
          Action: "s3vectors:GetVectors",
          Resource: indexArn,
        },
      ],
    });
    await client.putVectorBucketPolicy({ vectorBucketArn, policy });
    const denied = { code: "AccessDeniedException", status: 403 };
    try {
      await until(
        async () =>
          Promise.all(
            [read, ...restricted].map(async (call) => {
              try {
                await call();
                return false;
              } catch (error) {
                expectError(error, AwsPermissionError, denied);
                return true;
              }
            }),
          ),
        (results) => results.every(Boolean),
        90_000,
        3_000,
      );
      expect((await client.listVectors({ indexArn })).vectors).toEqual([
        { key },
      ]);
      expect(
        (await client.queryVectors({ ...input, returnDistance: true })).vectors,
      ).toEqual([{ key, distance: expect.closeTo(0, 1) }]);
    } finally {
      await client.deleteVectorBucketPolicy({ vectorBucketArn });
    }
    const restored = await until(
      async () => {
        try {
          return await read();
        } catch (error) {
          expectError(error, AwsPermissionError, denied);
          return undefined;
        }
      },
      Boolean,
      90_000,
      3_000,
    );
    expect(restored?.vectors).toEqual([{ key }]);
  },
);
