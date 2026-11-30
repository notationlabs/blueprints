import { test, expect, afterAll } from "vitest";
import { api, bucketName, deleteBucket } from "./helpers";

const created: string[] = [];

afterAll(async () => {
  for (const name of created) {
    await deleteBucket(name);
  }
});

function ok(result: unknown) {
  return {
    status: 200,
    body: { success: true, errors: [], messages: [], result },
  };
}

test("a PUT of the r2.dev domain state that is already set succeeds and keeps the same domain and bucketId", async () => {
  const name = bucketName("mdom-idem");
  const create = await api("POST", "", { body: { name } });
  expect(create.status).toBe(200);
  created.push(name);

  const initial = await api("GET", `/${name}/domains/managed`);
  expect(initial.status).toBe(200);
  const { bucketId, domain } = initial.body.result;
  expect(bucketId).toMatch(/^[0-9a-f]{32}$/);
  expect(domain).toBe(`pub-${bucketId}.r2.dev`);
  const on = { enabled: true, bucketId, domain };
  const off = { enabled: false, bucketId, domain };
  expect(initial).toEqual(ok(off));

  // 1. A disable when the domain is already disabled.
  expect(
    await api("PUT", `/${name}/domains/managed`, { body: { enabled: false } }),
  ).toEqual(ok(off));
  expect(await api("GET", `/${name}/domains/managed`)).toEqual(ok(off));

  // 2. The first enable, then an enable when it is already enabled.
  expect(
    await api("PUT", `/${name}/domains/managed`, { body: { enabled: true } }),
  ).toEqual(ok(on));
  expect(await api("GET", `/${name}/domains/managed`)).toEqual(ok(on));
  expect(
    await api("PUT", `/${name}/domains/managed`, { body: { enabled: true } }),
  ).toEqual(ok(on));
  expect(await api("GET", `/${name}/domains/managed`)).toEqual(ok(on));

  // 3. A disable, then a disable when it is already disabled.
  expect(
    await api("PUT", `/${name}/domains/managed`, { body: { enabled: false } }),
  ).toEqual(ok(off));
  expect(await api("GET", `/${name}/domains/managed`)).toEqual(ok(off));
  expect(
    await api("PUT", `/${name}/domains/managed`, { body: { enabled: false } }),
  ).toEqual(ok(off));
  expect(await api("GET", `/${name}/domains/managed`)).toEqual(ok(off));

  // 4. The enable after enable -> disable gives the domain and bucketId of the first enable.
  expect(
    await api("PUT", `/${name}/domains/managed`, { body: { enabled: true } }),
  ).toEqual(ok(on));
  expect(await api("GET", `/${name}/domains/managed`)).toEqual(ok(on));
});
