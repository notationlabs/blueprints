import { test, expect, afterAll } from "vitest";
import {
  createBucket,
  getManagedDomain,
  putManagedDomain,
} from "../../../../blueprints/cloudflare/r2/bucket.ts";
import { accountId, bucketName, ok, removeBucket } from "./helpers";

const created: string[] = [];

afterAll(async () => {
  for (const name of created) {
    await removeBucket(name);
  }
});

test("a PUT of the r2.dev domain state that is already set succeeds and keeps the same domain and bucketId", async () => {
  const name = bucketName("mdom-idem");
  await createBucket({ account_id: accountId, name });
  created.push(name);
  const bucket = { account_id: accountId, bucket_name: name };
  const get = () => getManagedDomain(bucket);
  const put = (enabled: boolean) => putManagedDomain({ ...bucket, enabled });

  const initial = await get();
  const { bucketId, domain } = initial.result;
  expect(bucketId).toMatch(/^[0-9a-f]{32}$/);
  expect(domain).toBe(`pub-${bucketId}.r2.dev`);
  const on = { enabled: true, bucketId, domain };
  const off = { enabled: false, bucketId, domain };
  expect(initial).toEqual(ok(off));

  // 1. A disable when the domain is already disabled.
  expect(await put(false)).toEqual(ok(off));
  expect(await get()).toEqual(ok(off));

  // 2. The first enable, then an enable when it is already enabled.
  expect(await put(true)).toEqual(ok(on));
  expect(await get()).toEqual(ok(on));
  expect(await put(true)).toEqual(ok(on));
  expect(await get()).toEqual(ok(on));

  // 3. A disable, then a disable when it is already disabled.
  expect(await put(false)).toEqual(ok(off));
  expect(await get()).toEqual(ok(off));
  expect(await put(false)).toEqual(ok(off));
  expect(await get()).toEqual(ok(off));

  // 4. The enable after enable -> disable gives the domain and bucketId of the first enable.
  expect(await put(true)).toEqual(ok(on));
  expect(await get()).toEqual(ok(on));
});
