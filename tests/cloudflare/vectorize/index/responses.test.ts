import { expect, test } from "vitest";
import {
  call,
  type CallRequest,
} from "../../../../blueprints/cloudflare/transport.ts";
import { axis, create, mutation } from "../helpers.ts";

test("info, metadata and vector calls return null result_info on success", async () => {
  const { at, processed, polling } = await create();
  const root = "/accounts/{account_id}/vectorize/v2/indexes/{index_name}/";
  const raw = async <T>(route: string, request: CallRequest = {}) => {
    const method = request.body === undefined ? "GET" : "POST";
    const response = await call<{ result: T; result_info: unknown }>(
      method + " " + root + route,
      { path: at, ...request },
      { requestTimeout: 20_000 },
    );
    expect(response.result_info, route).toBeNull();
    return response.result;
  };
  await raw("info");
  const propertyName = "price";
  const created = await raw<{ mutationId: string }>("metadata_index/create", {
    body: { propertyName, indexType: "number" },
  });
  await processed(mutation(created));
  await expect
    .poll(() => raw("metadata_index/list"), polling())
    .toEqual({ metadataIndexes: [{ propertyName, indexType: "Number" }] });
  await raw("metadata_index/delete", { body: { propertyName } });
  for (const route of ["insert", "upsert"]) {
    await raw(route, {
      header: { "Content-Type": "application/x-ndjson" },
      body: [],
    });
  }
  for (const route of ["get_by_ids", "delete_by_ids"]) {
    await raw(route, { body: { ids: [] } });
  }
  await raw("query", { body: { vector: axis(0) } });
  await raw("list");
});
