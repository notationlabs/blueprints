import { afterAll, expect, test } from "vitest";
import { bucketCall, failure } from "../helpers.ts";
import {
  catalogCall,
  cleanUp,
  disable,
  enable,
  makeCatalogBucket,
  readCatalog,
  token,
  type Maintenance,
} from "../catalog/setup.ts";

afterAll(cleanUp, 120_000);

const CONFIG = "/maintenance-configs";
const update = async (bucket: string, body: unknown) =>
  (await catalogCall<Maintenance>("POST", bucket, CONFIG, { body })).result;
const read = async (bucket: string) =>
  (
    await catalogCall<{
      maintenance_config: Maintenance;
      credential_status: string;
    }>("GET", bucket, CONFIG)
  ).result;

const enabled = async (body?: unknown) => {
  const bucket = await makeCatalogBucket();
  await enable(bucket, body);
  return bucket;
};

test("an update changes only the settings that it sends", async () => {
  const bucket = await enabled({ credential: { token } });
  let expected = (await read(bucket)).maintenance_config;
  const change = async (body: {
    compaction?: object;
    snapshot_expiration?: object;
  }) => {
    expected = {
      ...expected,
      compaction: { ...expected.compaction, ...body.compaction },
      snapshot_expiration: {
        ...expected.snapshot_expiration,
        ...body.snapshot_expiration,
      },
    };
    expect(await update(bucket, body)).toEqual(expected);
    expect(await read(bucket)).toEqual({
      maintenance_config: expected,
      credential_status: "present",
    });
    expect((await readCatalog(bucket)).maintenance_config).toEqual(expected);
  };
  await change({ compaction: { state: "disabled" } });
  await change({ compaction: { target_size_mb: "256" } });
  await change({ snapshot_expiration: { state: "enabled" } });
  await change({ snapshot_expiration: { max_snapshot_age: "36h" } });
  await change({ snapshot_expiration: { min_snapshots_to_keep: 0 } });
  await change({});
  await change({ compaction: { state: "enabled" } });
});

test("values outside the accepted ones are refused and change nothing", async () => {
  const bucket = await enabled();
  const before = await read(bucket);
  const age = { max_snapshot_age: "abc" };
  for (const [body, status, code] of [
    [{ compaction: { state: "nope" } }, 422, undefined],
    [{ compaction: { target_size_mb: "100" } }, 422, undefined],
    [{ snapshot_expiration: { min_snapshots_to_keep: -1 } }, 422, undefined],
    [{ snapshot_expiration: age }, 422, undefined],
    [
      { compaction: { state: "disabled" }, snapshot_expiration: age },
      422,
      undefined,
    ],
    [{ interval: "2h" }, 400, "40010"],
  ] as const) {
    const error = await failure(update(bucket, body));
    expect(error.status, JSON.stringify(body)).toBe(status);
    expect(error.code).toBe(code);
  }
  expect(await read(bucket)).toEqual(before);
});

test("target_size_mb is 64, 128, 256 or 512, sent as a string or a number and returned as a string", async () => {
  const bucket = await enabled();
  for (const size of ["64", 512, "128", 256]) {
    const answer = await update(bucket, {
      compaction: { target_size_mb: size },
    });
    expect(answer.compaction.target_size_mb).toBe(String(size));
  }
});

test("without a credential, compaction is on by default but an update can't enable it", async () => {
  const bucket = await enabled();
  const got = await read(bucket);
  expect(got.credential_status).toBe("absent");
  expect(got.maintenance_config.compaction.state).toBe("enabled");
  const missing = { status: 400, code: "40011" };
  expect(
    await failure(update(bucket, { compaction: { state: "enabled" } })),
  ).toMatchObject(missing);
  expect(
    await failure(
      update(bucket, { snapshot_expiration: { state: "enabled" } }),
    ),
  ).toMatchObject(missing);
  await update(bucket, { compaction: { state: "disabled" } });
  await update(bucket, { compaction: { target_size_mb: "64" } });
  expect((await read(bucket)).maintenance_config.compaction).toEqual({
    state: "disabled",
    target_size_mb: "64",
  });
});

test("a disabled catalog refuses the maintenance and credential calls", async () => {
  const bucket = await enabled();
  await disable(bucket);
  const inactive = { status: 404, code: "40402" };
  expect(await failure(read(bucket))).toMatchObject(inactive);
  expect(
    await failure(update(bucket, { compaction: { state: "disabled" } })),
  ).toMatchObject(inactive);
  expect(
    await failure(catalogCall("GET", bucket, "/credential/status")),
  ).toMatchObject(inactive);
  expect(
    await failure(
      catalogCall("POST", bucket, "/credential", { body: { token } }),
    ),
  ).toMatchObject({ status: 404, code: "40401" });
});

test("the calls still work on the catalog of a deleted bucket, and find none for a name that never had one", async () => {
  const bucket = await enabled({ credential: { token } });
  await bucketCall("DELETE", bucket);
  expect(await read(bucket)).toMatchObject({ credential_status: "present" });
  const changed = await update(bucket, {
    compaction: { target_size_mb: "64" },
  });
  expect(changed.compaction.target_size_mb).toBe("64");
  await catalogCall("POST", bucket, "/credential", { body: { token } });
  expect(
    (await catalogCall("GET", bucket, "/credential/status")).result,
  ).toEqual({ status: "valid" });

  const never = `${bucket}-never`;
  for (const call of [
    () => read(never),
    () => update(never, {}),
    () => catalogCall("GET", never, "/credential/status"),
    () => catalogCall("POST", never, "/credential", { body: { token } }),
  ]) {
    expect(await failure(call())).toMatchObject({
      status: 404,
      code: "40401",
    });
  }
});

test("a bucket without a catalog has no maintenance settings or credential", async () => {
  const bucket = await makeCatalogBucket();
  for (const call of [
    () => read(bucket),
    () => update(bucket, {}),
    () => catalogCall("GET", bucket, "/credential/status"),
    () => catalogCall("POST", bucket, "/credential", { body: { token } }),
  ]) {
    expect(await failure(call())).toMatchObject({
      status: 404,
      code: "40401",
    });
  }
});
