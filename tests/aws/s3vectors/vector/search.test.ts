import { expect, test } from "vitest";
import type {
  PutVectorsInput,
  QueryVectorsInput,
} from "../../../../blueprints/aws/s3vectors/index.ts";
import { client, invalid, required, resources, settings } from "../helpers.ts";

const { bucket, index } = resources();

test(
  "Vector search ranks by distance and ENHANCED filters on strings, numbers, booleans and list elements",
  { tags: ["cost"] },
  async () => {
    const { vectorBucketName } = await bucket();
    const { indexName, indexArn } = await index({
      vectorBucketName,
      ...settings,
      metadataConfiguration: { nonFilterableMetadataKeys: ["source"] },
    });
    const data = { float32: [1, 0] };
    const vectors: PutVectorsInput["vectors"] = [
      {
        key: "near",
        data,
        metadata: { language: "en", year: 2025, source: "alpha" },
      },
      {
        key: "middle",
        data: { float32: [0, 1] },
        metadata: {
          language: "fr",
          year: 2026,
          public: true,
          tags: ["fruit", "pear"],
          source: "beta",
        },
      },
      {
        key: "far",
        data: { float32: [-1, 0] },
        metadata: {
          language: "fr",
          year: 2026,
          public: true,
          tags: ["tree"],
          source: "gamma",
        },
      },
    ];
    await client.putVectors({ indexArn, vectors });
    const input = { indexArn, topK: 3, queryVector: data };
    const result = await client.queryVectors(input);
    expect(result.distanceMetric).toBe("cosine");
    expect(result.vectors).toEqual([
      { key: "near" },
      { key: "middle" },
      { key: "far" },
    ]);
    expect(
      (await client.queryVectors({ ...input, returnScores: true })).vectors,
    ).toEqual(result.vectors);
    const detailed = await client.queryVectors({
      vectorBucketName,
      indexName,
      topK: 3,
      queryVector: data,
      returnDistance: true,
      returnMetadata: true,
    });
    expect(detailed.vectors).toEqual(
      vectors.map(({ key, metadata }, distance) => ({
        key,
        metadata,
        distance: expect.closeTo(distance, 1),
      })),
    );
    const filter: QueryVectorsInput["filter"] = {
      $and: [
        { language: { $startsWith: "f" } },
        { year: { $gt: 2025 } },
        { public: true },
        { tags: { $eq: "pear" } },
      ],
    };
    expect(
      (await client.queryVectors({ ...input, queryMode: "ENHANCED", filter }))
        .vectors,
    ).toEqual([{ key: "middle" }]);
    expect(
      (await client.queryVectors({ ...input, filter: { year: 2020 } })).vectors,
    ).toEqual([]);
    const years = Array.from({ length: 100 }, (_, i) => 1926 + i);
    const byYear = (values: number[]) =>
      client.queryVectors({ ...input, filter: { year: { $in: values } } });
    expect((await byYear(years)).vectors).toEqual([{ key: "near" }]);
    await invalid(
      byYear([...years, 2026]),
      "Filter must have at most 100 constraints",
    );
    await invalid(
      client.queryVectors({ ...input, filter: { source: "alpha" } }),
      "Invalid use of non-filterable metadata in filter",
    );
    await invalid(
      client.queryVectors({ ...input, filter: {} }),
      "Invalid filter",
    );
    await invalid(
      client.queryVectors({ ...input, queryMode: "CLASSIC" }),
      "queryMode cannot be CLASSIC when indexMode is ENHANCED",
    );
  },
);

test(
  "Text search returns BM25 by matched key and hybrid search adds a fused score and vector distance",
  { tags: ["cost"] },
  async () => {
    const { vectorBucketName } = await bucket();
    const { indexArn } = await index({
      ...settings,
      vectorBucketName,
      metadataConfiguration: {
        nonFilterableMetadataKeys: ["body"],
        textSearchConfigurations: [
          { metadataKey: "title", language: "en" },
          { metadataKey: "body" },
        ],
      },
    });
    const data = { float32: [1, 0] };
    const first = {
      key: "fruit",
      data,
      metadata: { title: "Fresh apples", body: ["pear orchard", "seeds"] },
    };
    const second = { key: "stone", data: { float32: [0, 1] } };
    await client.putVectors({ indexArn, vectors: [first, second] });
    const queryTexts = [
      { metadataKey: "title", text: "apple" },
      { metadataKey: "body", text: "orchard" },
    ];
    const input = { indexArn, topK: 2, queryTexts };
    expect((await client.queryVectors(input)).vectors).toEqual([
      { key: first.key },
    ]);
    const text = await client.queryVectors({
      ...input,
      returnMetadata: true,
      returnDistance: true,
      returnScores: true,
    });
    expect(text.distanceMetric).toBe("cosine");
    expect(text.vectors).toHaveLength(1);
    const [match] = text.vectors;
    expect(match!.key).toBe(first.key);
    expect(match!.metadata).toEqual(first.metadata);
    expect(match!.distance).toBeUndefined();
    expect(match!.scores?.fused).toBeUndefined();
    expect(match!.scores?.vectorDistance).toBeUndefined();
    const scores = match!.scores!.bm25Scores!;
    expect(scores.map((s) => s.metadataKey).sort()).toEqual(["body", "title"]);
    expect(scores.every((s) => s.score > 0)).toBe(true);
    const hybrid = await client.queryVectors({
      ...input,
      queryVector: data,
      returnDistance: true,
      returnScores: true,
      returnMetadata: true,
    });
    expect(hybrid.vectors.map((v) => v.key)).toEqual([first.key, second.key]);
    const [both, vectorOnly] = hybrid.vectors;
    expect(both).toMatchObject({
      distance: expect.closeTo(0, 1),
      metadata: first.metadata,
      scores: { fused: expect.any(Number), vectorDistance: both!.distance },
    });
    expect(both!.scores!.bm25Scores!.map((s) => s.metadataKey).sort()).toEqual([
      "body",
      "title",
    ]);
    expect(vectorOnly).toEqual({
      key: second.key,
      distance: expect.closeTo(1, 1),
      metadata: {},
      scores: {
        fused: expect.any(Number),
        vectorDistance: vectorOnly!.distance,
      },
    });
    expect(both!.scores!.fused!).toBeGreaterThan(vectorOnly!.scores!.fused!);
  },
);

test(
  "A hybrid result found only by its text has a fused score and a BM25 score but no distance",
  { tags: ["cost"] },
  async () => {
    const { vectorBucketName } = await bucket();
    const { indexArn } = await index({
      ...settings,
      vectorBucketName,
      metadataConfiguration: {
        textSearchConfigurations: [{ metadataKey: "title" }],
      },
    });
    // Enough closer vectors to keep the text match out of the vector results.
    await client.putVectors({
      indexArn,
      vectors: Array.from({ length: 500 }, (_, i) => ({
        key: "near" + i,
        data: { float32: [1, i / 10000] },
      })),
    });
    const data = { float32: [-1, 0] };
    await client.putVectors({
      indexArn,
      vectors: [{ key: "text", data, metadata: { title: "orchard" } }],
    });
    const { vectors } = await client.queryVectors({
      indexArn,
      topK: 2,
      queryVector: { float32: [1, 0] },
      queryTexts: [{ metadataKey: "title", text: "orchard" }],
      returnDistance: true,
      returnScores: true,
    });
    expect(vectors).toHaveLength(2);
    expect(vectors.find((v) => v.key === "text")).toEqual({
      key: "text",
      scores: {
        fused: expect.any(Number),
        bm25Scores: [{ metadataKey: "title", score: expect.any(Number) }],
      },
    });
    expect(vectors.find((v) => v.key !== "text")).toMatchObject({
      key: expect.stringMatching(/^near/),
      distance: expect.any(Number),
    });
  },
);

test(
  "Queries require topK and a search input and reject invalid, repeated or unconfigured text keys",
  { tags: ["cost"] },
  async () => {
    const { vectorBucketName } = await bucket();
    const keys = Array.from({ length: 10 }, (_, i) => ({
      metadataKey: "key" + i,
    }));
    const { indexArn } = await index({
      ...settings,
      vectorBucketName,
      metadataConfiguration: {
        textSearchConfigurations: keys,
      },
    });
    const queryVector = { float32: [1, 0] };
    await invalid(
      client.queryVectors({ indexArn, queryVector } as never),
      required("topK"),
    );
    await invalid(
      client.queryVectors({ indexArn, topK: 0, queryVector }),
      "1 validation error detected. Value at '/topK' failed to satisfy constraint: Member must be greater than or equal to 1",
    );
    await invalid(
      client.queryVectors({ indexArn, topK: 10001, queryVector }),
      "topK must be between 1 and 10000",
    );
    expect(
      (await client.queryVectors({ indexArn, topK: 10000, queryVector }))
        .vectors,
    ).toEqual([]);
    await invalid(
      client.queryVectors({ indexArn, topK: 1 } as never),
      "Query must provide a queryVector, queryTexts, or both",
    );
    const query = (queryTexts: unknown[]) =>
      client.queryVectors({ indexArn, topK: 1, queryTexts } as never);
    const term = { metadataKey: "key0", text: "word" };
    await invalid(
      query([term, term]),
      "queryTexts must not contain duplicate metadataKeys",
    );
    await invalid(
      query([{ ...term, metadataKey: "missing" }]),
      "One or more metadataKeys in queryTexts are not configured for text search on this index",
    );
    await invalid(
      query([{ text: "word" }]),
      required("queryTexts/0/metadataKey"),
    );
    await invalid(
      query([{ metadataKey: "key0" }]),
      required("queryTexts/0/text"),
    );
    for (const text of ["", "x".repeat(1025)]) {
      await invalid(
        query([{ ...term, text }]),
        "1 validation error detected. Value with length {length} at '/queryTexts/0/text' failed to satisfy constraint: Member must have length between 1 and 1024, inclusive",
      );
    }
    const vectors = [
      { key: "book", data: queryVector, metadata: { key9: "orchard" } },
    ];
    await client.putVectors({ indexArn, vectors });
    const queryTexts = keys.map(({ metadataKey }) => ({
      metadataKey,
      text: "orchard",
    }));
    const result = await client.queryVectors({ indexArn, topK: 1, queryTexts });
    expect(result.vectors).toEqual([{ key: "book" }]);
    for (const terms of [
      [],
      [...queryTexts, { ...term, metadataKey: "extra" }],
    ]) {
      await invalid(
        query(terms),
        "1 validation error detected. Value with length {length} at '/queryTexts' failed to satisfy constraint: Member must have length between 1 and 10, inclusive",
      );
    }
  },
);

test(
  "Full-text search skips numeric metadata and removing a search key leaves the stored values intact",
  { tags: ["cost"] },
  async () => {
    const { vectorBucketName } = await bucket();
    const key = { metadataKey: "title" };
    const config = { textSearchConfigurations: [key] };
    const { indexArn } = await index({
      ...settings,
      vectorBucketName,
      metadataConfiguration: config,
    });
    const data = { float32: [1, 0] };
    const vectors = [
      { key: "string", data, metadata: { title: "2026" } },
      { key: "number", data, metadata: { title: 2026 } },
    ];
    await client.putVectors({ indexArn, vectors });
    const query = () =>
      client.queryVectors({
        indexArn,
        topK: 2,
        queryTexts: [{ ...key, text: "2026" }],
      });
    const read = async () =>
      (
        await client.getVectors({
          indexArn,
          keys: ["string", "number"],
          returnData: true,
          returnMetadata: true,
        })
      ).vectors;
    expect(await read()).toEqual(expect.arrayContaining(vectors));
    expect((await query()).vectors).toEqual([{ key: "string" }]);
    await client.updateMetadataConfiguration({ indexArn, delete: config });
    expect(
      (await client.getIndex({ indexArn })).index.metadataConfiguration,
    ).toBeUndefined();
    await invalid(
      query(),
      "One or more metadataKeys in queryTexts are not configured for text search on this index",
    );
    expect(await read()).toEqual(expect.arrayContaining(vectors));
    expect(
      (
        await client.queryVectors({
          indexArn,
          topK: 2,
          queryVector: data,
          filter: { title: 2026 },
        })
      ).vectors,
    ).toEqual([{ key: "number" }]);
  },
);
