import { expect, test } from "vitest";
import { CloudflareNotFoundError } from "../../../../blueprints/cloudflare/transport.ts";
import {
  account,
  axis,
  create,
  deleted,
  expectError,
  failure,
  indexName,
  missing,
  settle,
  vectorize,
} from "../helpers.ts";

test("vector operations report an unknown index and eventually reject a deleted index with different codes from list", async () => {
  const at = { ...account, index_name: indexName() };
  const body = [{ id: "v", values: axis(0) }];
  const ids = ["v"];
  const calls = [
    () => vectorize.insertVectors({ ...at, body }),
    () => vectorize.upsertVectors({ ...at, body }),
    () => vectorize.getVectorsByIds({ ...at, ids }),
    () => vectorize.queryVectors({ ...at, vector: axis(0) }),
    () => vectorize.deleteVectorsByIds({ ...at, ids }),
  ];
  expectError(
    await failure(vectorize.listVectors(at)),
    CloudflareNotFoundError,
    missing,
  );
  for (const call of calls) {
    expectError(await failure(call()), CloudflareNotFoundError, {
      status: 404,
      code: "40040",
      message: "The index was not found",
    });
  }
  await create({ name: at.index_name });
  await vectorize.deleteIndex(at);
  expectError(
    await failure(vectorize.listVectors(at)),
    CloudflareNotFoundError,
    deleted,
  );

  // Wait for a read to see deletion before checking writes against this name.
  await expect
    .poll(
      async () => {
        const response = await settle(
          vectorize.getVectorsByIds({ ...at, ids }),
        );
        return response.ok ? undefined : response.error.code;
      },
      { timeout: 90_000, interval: 3_000 },
    )
    .toBe("40027");
  for (const call of calls) {
    expectError(await failure(call()), CloudflareNotFoundError, {
      status: 410,
      code: "40027",
      message: "index deleted",
    });
  }
});
