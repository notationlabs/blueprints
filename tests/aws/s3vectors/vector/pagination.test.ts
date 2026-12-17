import { expect, test } from "vitest";
import { between, client, invalid, resources, settings } from "../helpers.ts";

const { bucket, index } = resources();

test(
  "ListVectors partitions the index into disjoint segments and resumes each segment with its own token",
  { tags: ["cost"] },
  async () => {
    const { vectorBucketName } = await bucket();
    const { indexArn } = await index({ vectorBucketName, ...settings });
    const vectors = Array.from({ length: 25 }, (_, i) => ({
      key: "key-" + i,
      data: { float32: [1, i] },
    }));
    await client.putVectors({ indexArn, vectors });
    async function scan(segment: {
      segmentCount?: number;
      segmentIndex?: number;
    }) {
      let nextToken: string | undefined;
      const keys: string[] = [];
      for (let page = 0; page < 30; page++) {
        const result = await client.listVectors({
          indexArn,
          ...segment,
          nextToken,
          maxResults: 4,
        });
        expect(result.vectors.length).toBeLessThanOrEqual(4);
        keys.push(...result.vectors.map((v) => v.key));
        if (!result.nextToken) return keys.sort();
        nextToken = result.nextToken;
      }
      throw new Error("ListVectors did not finish within 30 pages");
    }
    const expected = vectors.map((v) => v.key).sort();
    expect(await scan({})).toEqual(expected);
    const left = await scan({ segmentCount: 2, segmentIndex: 0 });
    const right = await scan({ segmentCount: 2, segmentIndex: 1 });
    expect(left).not.toEqual([]);
    expect(right).not.toEqual([]);
    expect([...left, ...right].sort()).toEqual(expected);
    expect(await scan({ segmentCount: 2 })).toEqual(left);
    expect(await scan({ segmentIndex: 0 })).toEqual(expected);
    const segmentIndex = left.length > right.length ? 0 : 1;
    const { nextToken } = await client.listVectors({
      indexArn,
      segmentCount: 2,
      segmentIndex,
      maxResults: 1,
    });
    expect(nextToken).toBeTruthy();
    for (const change of [
      { segmentCount: 2, segmentIndex: 1 - segmentIndex },
      { segmentCount: 3, segmentIndex },
    ]) {
      await invalid(
        client.listVectors({ indexArn, maxResults: 1, nextToken, ...change }),
        "Segment count and segment index inputs must not be changed in between paginated calls",
      );
    }
    for (const segment of [
      { segmentIndex: 1 },
      { segmentCount: 2, segmentIndex: 2 },
    ]) {
      await invalid(
        client.listVectors({ indexArn, ...segment }),
        "Segment index is zero-indexed and must be smaller than segment count",
      );
    }
    for (const segmentCount of [0, 17])
      await invalid(
        client.listVectors({ indexArn, segmentCount }),
        between("segmentCount", 1, 16),
      );
    for (const maxResults of [0, 1001])
      await invalid(
        client.listVectors({ indexArn, maxResults }),
        between("maxResults", 1, 1000),
      );
    await invalid(
      client.listVectors({ indexArn, nextToken: "bad" }),
      "Invalid page token",
    );
  },
);

test(
  "QueryVectors returns 100 results per page and keeps the original ranking across an intervening delete",
  { tags: ["cost"] },
  async () => {
    const { vectorBucketName } = await bucket();
    const { indexArn } = await index({
      vectorBucketName,
      ...settings,
      distanceMetric: "euclidean",
    });
    const vectors = Array.from({ length: 110 }, (_, i) => ({
      key: "v" + i,
      data: { float32: [i, 0] },
    }));
    await client.putVectors({ indexArn, vectors });
    const input = {
      indexArn,
      topK: 110,
      queryVector: { float32: [0, 0] },
      returnDistance: true,
    };
    const first = await client.queryVectors(input);
    expect(first.vectors).toHaveLength(100);
    expect(first.nextToken).toBeTruthy();
    expect(first.vectors.map((v) => v.key)).toEqual(
      vectors.slice(0, 100).map((v) => v.key),
    );
    const next = { ...input, nextToken: first.nextToken };
    for (const change of [
      { topK: 109 },
      { queryVector: { float32: [110, 0] } },
      { filter: { genre: "fiction" } },
    ]) {
      await invalid(
        client.queryVectors({ ...next, ...change }),
        "Invalid page token",
      );
    }
    const projected = await client.queryVectors({
      ...next,
      returnDistance: false,
      returnMetadata: true,
    });
    expect(projected.vectors).toEqual(
      vectors.slice(100).map(({ key }) => ({ key, metadata: {} })),
    );
    await client.deleteVectors({ indexArn, keys: ["v105"] });
    expect(
      (await client.getVectors({ indexArn, keys: ["v105"] })).vectors,
    ).toEqual([]);
    const last = await client.queryVectors(next);
    expect(last.vectors.map((v) => v.key)).toEqual(
      vectors.slice(100).map((v) => v.key),
    );
    expect(last.nextToken).toBeUndefined();
    expect(last.distanceMetric).toBe("euclidean");
    const distances = [...first.vectors, ...last.vectors].map(
      (v) => v.distance!,
    );
    expect(distances[0]).toBe(0);
    for (const i of [50, 100]) {
      expect(distances[i]! / (i * i)).toBeCloseTo(1, 1);
    }
    expect(distances.every((d, i) => i === 0 || d > distances[i - 1]!)).toBe(
      true,
    );
    await invalid(
      client.queryVectors({ ...input, nextToken: "bad" }),
      "Invalid page token",
    );
  },
);

test(
  "Put and delete accept 500 keys and get accepts 100, with validation errors for empty or overlong batches",
  { tags: ["cost"] },
  async () => {
    const { vectorBucketName } = await bucket();
    const { indexArn } = await index({ vectorBucketName, ...settings });
    const keys = Array.from({ length: 500 }, (_, i) => "key" + i);
    const put = (items: string[]) =>
      client.putVectors({
        indexArn,
        vectors: items.map((key) => ({ key, data: { float32: [1, 0] } })),
      });
    const get = (keys: string[]) => client.getVectors({ indexArn, keys });
    const remove = (keys: string[]) => client.deleteVectors({ indexArn, keys });
    for (const [request, member, limit] of [
      [put, "vectors", 500],
      [get, "keys", 100],
      [remove, "keys", 500],
    ] as const) {
      for (const items of [[], [...keys.slice(0, limit), "extra"]]) {
        await invalid(
          request(items),
          "1 validation error detected. Value with length {length} at '/" +
            member +
            "' failed to satisfy constraint: Member must have length between 1 and " +
            limit +
            ", inclusive",
        );
      }
    }
    await put(keys);
    expect((await get(keys.slice(0, 100))).vectors).toHaveLength(100);
    const all = await client.listVectors({ indexArn, maxResults: 1000 });
    expect(all.vectors.map((v) => v.key).sort()).toEqual([...keys].sort());
    await remove(keys);
    expect((await client.listVectors({ indexArn })).vectors).toEqual([]);
  },
);

test(
  "ListVectors returns more than a megabyte of metadata on a single page",
  { tags: ["cost"] },
  async () => {
    const { vectorBucketName } = await bucket();
    const { indexArn } = await index({
      ...settings,
      vectorBucketName,
      metadataConfiguration: { nonFilterableMetadataKeys: ["body"] },
    });
    const body = "x".repeat(90_000);
    const vectors = Array.from({ length: 16 }, (_, i) => ({
      key: "v" + i,
      data: { float32: [1, 0] },
      metadata: { body },
    }));
    await client.putVectors({ indexArn, vectors });
    const result = await client.listVectors({ indexArn, returnMetadata: true });
    expect(result.nextToken).toBeUndefined();
    expect(result.vectors.map((v) => v.key).sort()).toEqual(
      vectors.map((v) => v.key).sort(),
    );
    expect(result.vectors.every((v) => v.metadata?.body === body)).toBe(true);
  },
);
