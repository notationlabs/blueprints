import { expect, test } from "vitest";
import { axis, create, mutation, vectorize } from "../helpers.ts";

const scaled = (factor: number) => axis(0).map((x) => x * factor);

// The query vector is twice the unit vector. The expected matches are in the
// order that Cloudflare returns them, closest first.
test.for([
  {
    metric: "cosine",
    matches: [
      ["near", 1],
      ["orthogonal", 0],
      ["opposite", -1],
    ],
  },
  {
    metric: "euclidean",
    matches: [
      ["near", 1],
      ["orthogonal", Math.sqrt(5)],
      ["opposite", 3],
    ],
  },
  {
    metric: "dot-product",
    matches: [
      ["near", 6],
      ["orthogonal", 0],
      ["opposite", -2],
    ],
  },
] as const)(
  "$metric queries return the closest vector first with its score",
  async ({ metric, matches }) => {
    const { at, processed, polling } = await create({
      config: { dimensions: 32, metric },
    });
    const inserted = await vectorize.insertVectors({
      ...at,
      body: [
        { id: "opposite", values: scaled(-1) },
        { id: "orthogonal", values: axis(1) },
        { id: "near", values: scaled(3) },
      ],
    });
    await processed(mutation(inserted));
    await expect
      .poll(async () => {
        const result = await vectorize.queryVectors({
          ...at,
          vector: scaled(2),
          returnValues: true,
        });
        return result.matches.map(({ id, score }) => [id, score]);
      }, polling())
      .toEqual(matches.map(([id, score]) => [id, expect.closeTo(score, 4)]));
  },
);
