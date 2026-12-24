import { afterAll, expect, test } from "vitest";
import { failure } from "../helpers.ts";
import {
  catalogCall,
  cleanUp,
  disable,
  enable,
  makeCatalogBucket,
  readCatalog,
  token,
} from "../catalog/setup.ts";

afterAll(cleanUp, 120_000);

const store = (bucket: string, body: unknown) =>
  catalogCall("POST", bucket, "/credential", { body });
const status = async (bucket: string) =>
  (await catalogCall<{ status: string }>("GET", bucket, "/credential/status"))
    .result;

test("a valid token is stored and never returned, and an invalid one is refused", async () => {
  const bucket = await makeCatalogBucket();
  await enable(bucket);
  expect(await status(bucket)).toEqual({ status: "absent" });
  expect(await failure(store(bucket, { token: "x".repeat(40) }))).toMatchObject(
    { status: 400, code: "30004" },
  );
  expect((await failure(store(bucket, {}))).status).toBe(422);
  expect(await status(bucket)).toEqual({ status: "absent" });
  const stored = await store(bucket, { token });
  expect(await status(bucket)).toEqual({ status: "valid" });
  const catalog = await readCatalog(bucket);
  expect(catalog.credential_status).toBe("present");
  expect(JSON.stringify([stored, catalog])).not.toContain(token);
  await disable(bucket);
  await enable(bucket);
  expect(await status(bucket)).toEqual({ status: "valid" });
});
