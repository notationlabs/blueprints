import { expect, test } from "vitest";
import { client, invalid, required, resources, settings } from "../helpers.ts";

const { bucket, index } = resources();

test(
  "Vector writes need a key and float32 data and reads and deletes need keys",
  { tags: ["cost"] },
  async () => {
    const { vectorBucketName } = await bucket();
    const { indexArn } = await index({ vectorBucketName, ...settings });
    await invalid(
      client.putVectors({ indexArn } as never),
      required("vectors"),
    );
    await invalid(client.getVectors({ indexArn } as never), required("keys"));
    await invalid(
      client.deleteVectors({ indexArn } as never),
      required("keys"),
    );
    const data = { float32: [1, 0] };
    const put = (item: unknown) =>
      client.putVectors({ indexArn, vectors: [item] } as never);
    await invalid(put({ data }), required("vectors/0/key"));
    await invalid(put({ key: "x" }), required("vectors/0/data"));
    await invalid(put({ key: "x", data: {} }), required("vectors/0/data"));
    for (const key of ["", "a".repeat(1025)]) {
      await invalid(
        put({ key, data }),
        "1 validation error detected. Value with length {length} at '/vectors/0/key' failed to satisfy constraint: Member must have length between 1 and 1024, inclusive",
      );
    }
    const long = "a".repeat(1024);
    await put({ key: long, data });
    expect(
      (await client.getVectors({ indexArn, keys: [long] })).vectors,
    ).toEqual([{ key: long }]);
  },
);

test(
  "Duplicate keys and a wrong dimension reject a batch without applying the valid entries",
  { tags: ["cost"] },
  async () => {
    const { vectorBucketName } = await bucket();
    const { indexArn } = await index({ vectorBucketName, ...settings });
    const original = { key: "a", data: { float32: [1, 0] } };
    const changed = { key: "a", data: { float32: [0, 1] } };
    const repeated = { key: "a", data: { float32: [-1, 0] } };
    const added = { key: "b", data: changed.data };
    await client.putVectors({ indexArn, vectors: [original] });
    const read = async () =>
      (
        await client.getVectors({
          indexArn,
          keys: ["a", "b", "bad"],
          returnData: true,
        })
      ).vectors;
    await invalid(
      client.putVectors({
        indexArn,
        vectors: [changed, added, { key: "bad", data: { float32: [1] } }],
      }),
      "Invalid record for key 'bad': vector must have length 2, but has length 1",
    );
    expect(await read()).toEqual([original]);
    await invalid(
      client.putVectors({ indexArn, vectors: [added, changed, repeated] }),
      "Request must not contain duplicate keys",
    );
    expect(await read()).toEqual([original]);
    await invalid(
      client.deleteVectors({ indexArn, keys: ["a", "a"] }),
      "Request must not contain duplicate keys",
    );
    expect(await read()).toEqual([original]);
  },
);

test(
  "Cosine rejects zero vectors and invalid dimensions while Euclidean stores the zero vector",
  { tags: ["cost"] },
  async () => {
    const { vectorBucketName } = await bucket();
    const { indexArn } = await index({ vectorBucketName, ...settings });
    const euclidean = await index({
      vectorBucketName,
      ...settings,
      indexName: "euclidean",
      distanceMetric: "euclidean",
    });
    const zero = { key: "zero", data: { float32: [0, 0] } };
    await invalid(
      client.putVectors({ indexArn, vectors: [zero] }),
      "Invalid record for key 'zero': cosine distance does not support vectors with zero norm",
    );
    for (const queryVector of [zero.data, { float32: [1] }]) {
      await invalid(
        client.queryVectors({ indexArn, queryVector, topK: 1 }),
        "Query vector contains invalid values or is invalid for this index",
      );
    }
    await client.putVectors({ indexArn: euclidean.indexArn, vectors: [zero] });
    const result = await client.queryVectors({
      indexArn: euclidean.indexArn,
      queryVector: zero.data,
      returnDistance: true,
      topK: 1,
    });
    expect(result.distanceMetric).toBe("euclidean");
    expect(result.vectors).toEqual([{ key: "zero", distance: 0 }]);
  },
);

test(
  "Metadata accepts scalar values and homogeneous number and string lists but refuses nested objects, null and invalid arrays",
  { tags: ["cost"] },
  async () => {
    const { vectorBucketName } = await bucket();
    const { indexArn } = await index({ vectorBucketName, ...settings });
    const data = { float32: [1, 0] };
    const key = "item";
    const metadata = {
      flag: true,
      count: 42,
      text: "alpha",
      labels: ["red", "green"],
      ids: [2, 3],
    };
    await client.putVectors({ indexArn, vectors: [{ key, data, metadata }] });
    const put = (value: unknown) =>
      client.putVectors({
        indexArn,
        vectors: [{ key, data, metadata: { field: value } }],
      } as never);
    for (const value of [{ nested: "yes" }, null]) {
      await invalid(
        put(value),
        "Invalid record for key 'item': Metadata values must be strings, numbers, booleans, or arrays",
      );
    }
    for (const value of [[true], [1, "red"]]) {
      await invalid(
        put(value),
        "Invalid record for key 'item': Metadata array values must be strings or numbers",
      );
    }
    await invalid(
      put([]),
      "Invalid record for key 'item': Empty arrays are not allowed in metadata",
    );
    expect(
      (await client.getVectors({ indexArn, keys: [key], returnMetadata: true }))
        .vectors,
    ).toEqual([{ key, metadata }]);
  },
);

test(
  "Metadata limits count keys and bytes and a long non-filterable string survives the filterable value limit",
  { tags: ["cost"] },
  async () => {
    const { vectorBucketName } = await bucket();
    const { indexArn } = await index({
      vectorBucketName,
      ...settings,
      metadataConfiguration: { nonFilterableMetadataKeys: ["body"] },
    });
    const key = "item";
    const write = (metadata: Record<string, string>) =>
      client.putVectors({
        indexArn,
        vectors: [{ key, data: { float32: [1, 0] }, metadata }],
      });
    const value = "é".repeat(1024);
    const entries = Object.fromEntries(
      Array.from({ length: 48 }, (_, i) => ["key" + i, "v"]),
    );
    const metadata = { ...entries, body: value + "x", ["x".repeat(63)]: value };
    await write(metadata);
    await invalid(
      write({ ...metadata, extra: "v" }),
      "Invalid record for key 'item': Metadata object must have at most 50 keys",
    );
    await invalid(
      write({ ["x".repeat(64)]: "v" }),
      "Invalid record for key 'item': Metadata keys must have between 1 and 63 characters",
    );
    await invalid(
      write({ filterable: value + "x" }),
      "Invalid record for key 'item': Metadata value is invalid: exceeds 2048 byte string limit",
    );
    expect(
      (await client.getVectors({ indexArn, keys: [key], returnMetadata: true }))
        .vectors,
    ).toEqual([{ key, metadata }]);
  },
);

test(
  "ENHANCED enforces separate byte limits on filterable metadata and the whole metadata object",
  { tags: ["cost"] },
  async () => {
    const { vectorBucketName } = await bucket();
    const { indexArn } = await index({
      ...settings,
      vectorBucketName,
      metadataConfiguration: { nonFilterableMetadataKeys: ["body", "extra"] },
    });
    const key = "item";
    const write = (metadata: Record<string, string>) =>
      client.putVectors({
        indexArn,
        vectors: [{ key, data: { float32: [1, 0] }, metadata }],
      });
    const read = async () =>
      (await client.getVectors({ indexArn, keys: [key], returnMetadata: true }))
        .vectors[0]!.metadata;
    // Use adjacent accepted and rejected sizes for these keys. AWS counts more than just the values.
    const fields = Object.fromEntries(
      Array.from({ length: 20 }, (_, i) => [
        String.fromCharCode(65 + i),
        "x".repeat(i === 0 ? 1864 : 2048),
      ]),
    );
    await write(fields);
    await invalid(
      write({ ...fields, A: fields.A + "x" }),
      "Invalid record for key 'item': Filterable metadata must have at most 40960 bytes",
    );
    expect(await read()).toEqual(fields);
    const atLimit: Record<string, string>[] = [
      { body: "x".repeat(102384) },
      { body: "x".repeat(51000), extra: "x".repeat(51371) },
    ];
    for (const metadata of atLimit) {
      await write(metadata);
      await invalid(
        write({ ...metadata, body: metadata.body + "x" }),
        "Invalid record for key 'item': Metadata object must have at most 102400 bytes",
      );
      expect(await read()).toEqual(metadata);
    }
  },
);
