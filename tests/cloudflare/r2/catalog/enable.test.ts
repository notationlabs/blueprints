import { afterAll, expect, test } from "vitest";
import { bucketCall, failure, makeBucket, settle, track } from "../helpers.ts";
import {
  catalogCall,
  cleanUp,
  deleteCatalog,
  disable,
  enable,
  listCatalogs,
  makeCatalogBucket,
  readCatalog,
  token,
} from "./setup.ts";

afterAll(cleanUp, 120_000);

const notFound = (code: string) => ({ status: 404, code });
const listed = async (bucket: string) =>
  (await listCatalogs()).find((catalog) => catalog.bucket === bucket);

test("a bucket without a catalog answers the read, disable and delete with 404, and only a bucket that exists can be enabled", async () => {
  const bucket = await makeCatalogBucket();
  for (const call of [
    () => readCatalog(bucket),
    () => disable(bucket),
    () => deleteCatalog(bucket),
  ]) {
    expect(await failure(call())).toMatchObject(notFound("40401"));
  }
  expect(await listed(bucket)).toBeUndefined();
  expect(await failure(enable(`${bucket}-absent`))).toMatchObject(
    notFound("40406"),
  );
});

test("an enabled catalog is active with default maintenance settings, and enabling it again changes nothing", async () => {
  const bucket = await makeCatalogBucket();
  const made = (await enable(bucket)).result;
  const account = process.env.CLOUDFLARE_ACCOUNT_ID;
  expect(made).toEqual({
    id: expect.any(String),
    name: `${account}_${bucket}`,
    catalog_uri: `https://catalog.cloudflarestorage.com/${account}/${bucket}`,
  });
  const got = await readCatalog(bucket);
  expect(got).toEqual({
    ...made,
    bucket,
    status: "active",
    jurisdiction: "default",
    credential_status: "absent",
    maintenance_config: {
      interval: "1h",
      compaction: { state: "enabled", target_size_mb: "128" },
      snapshot_expiration: {
        state: "disabled",
        min_snapshots_to_keep: 100,
        max_snapshot_age: "7d",
      },
    },
  });
  const { credential_status: _, ...entry } = got;
  expect(await listed(bucket)).toEqual(entry);
  expect((await enable(bucket)).result).toEqual(made);
  expect(await failure(enable(bucket, { jurisdiction: "eu" }))).toMatchObject({
    status: 400,
    code: "40018",
  });
  expect(
    await failure(enable(bucket, { jurisdiction: "fedramp" })),
  ).toMatchObject({ status: 403, code: "40306" });
  expect(await readCatalog(bucket)).toEqual(got);
});

test("enable stores a valid credential, and an invalid one enables nothing", async () => {
  const bucket = await makeCatalogBucket();
  const invalid = { credential: { token: "x".repeat(40) } };
  const refused = { status: 400, code: "30004" };
  expect(await failure(enable(bucket, invalid))).toMatchObject(refused);
  expect(await failure(readCatalog(bucket))).toMatchObject(notFound("40401"));
  const answer = await enable(bucket, { credential: { token } });
  const got = await readCatalog(bucket);
  expect(got.credential_status).toBe("present");
  const all = await listCatalogs();
  expect(JSON.stringify([answer, got, all])).not.toContain(token);
  expect(await failure(enable(bucket, invalid))).toMatchObject(refused);
  expect(await readCatalog(bucket)).toEqual(got);
});

test("enable with a credential stores it on a catalog that is already enabled", async () => {
  const bucket = await makeCatalogBucket();
  const made = (await enable(bucket)).result;
  const compact = () =>
    catalogCall("POST", bucket, "/maintenance-configs", {
      body: { compaction: { state: "enabled" } },
    });
  expect(await failure(compact())).toMatchObject({ code: "40011" });
  expect((await enable(bucket, { credential: { token } })).result).toEqual(
    made,
  );
  expect((await readCatalog(bucket)).credential_status).toBe("present");
  expect(
    (await catalogCall("GET", bucket, "/credential/status")).result,
  ).toEqual({ status: "valid" });
  await compact();
});

test("disable keeps the ID and the settings' values but turns maintenance off, and enable doesn't turn it on again", async () => {
  const bucket = await makeCatalogBucket();
  await enable(bucket, { credential: { token } });
  await catalogCall("POST", bucket, "/maintenance-configs", {
    body: {
      compaction: { target_size_mb: "256" },
      snapshot_expiration: { state: "enabled", min_snapshots_to_keep: 10 },
    },
  });
  const active = await readCatalog(bucket);
  await disable(bucket);
  const { compaction, snapshot_expiration } = active.maintenance_config;
  const off = {
    ...active,
    status: "inactive",
    maintenance_config: {
      interval: "1h",
      compaction: { ...compaction, state: "disabled" },
      snapshot_expiration: { ...snapshot_expiration, state: "disabled" },
    },
  };
  expect(await readCatalog(bucket)).toEqual(off);
  expect(await listed(bucket)).toMatchObject({ status: "inactive" });
  await disable(bucket);
  await enable(bucket);
  expect(await readCatalog(bucket)).toEqual({ ...off, status: "active" });
});

test("an eu bucket has no catalog, and a name in two jurisdictions enables the default one", async () => {
  const bucket = await makeBucket("catalog-eu", "eu");
  expect(await failure(enable(bucket))).toMatchObject(notFound("40406"));
  track(bucket);
  await bucketCall("PUT", bucket);
  try {
    await enable(bucket);
    expect(await readCatalog(bucket)).toMatchObject({
      jurisdiction: "default",
      status: "active",
    });
  } finally {
    await settle(deleteCatalog(bucket));
  }
});
