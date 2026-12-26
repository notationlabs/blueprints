import { afterAll, expect, test } from "vitest";
import {
  accountId,
  bucketCall,
  deleteObjects,
  putObject,
  removeBuckets,
} from "../helpers.ts";
import {
  allow,
  api,
  catalog,
  cleanUp,
  make,
  makeQueue,
  notifications,
  post,
  read,
  refusal,
  removeQueues,
  setClass,
  wait,
} from "./support.ts";

const zoneId = process.env.CLOUDFLARE_TEST_ZONE_ID!;
const zone = process.env.CLOUDFLARE_TEST_ZONE_NAME!;
const domains: [string, string][] = [];
const catalogs: string[] = [];

const objects: string[] = [];
afterAll(() =>
  cleanUp(
    ...domains.map(([name, domain]) => () => {
      const request = { path: { domain } };
      const suffix = "/domains/custom/{domain}";
      return allow(bucketCall("DELETE", name, suffix, request), "10006");
    }),
    ...catalogs.map(
      (name) => () => allow(catalog("POST", name, "/delete"), "40401"),
    ),
    ...objects.map((name) => () => deleteObjects(name, ["kept"])),
    removeBuckets,
    removeQueues,
  ),
);

const cors = { rules: [{ allowed: { methods: ["GET"], origins: ["*"] } }] };
const lifecycle = {
  rules: [
    {
      id: "x",
      enabled: true,
      conditions: { prefix: "x/" },
      deleteObjectsTransition: { condition: { type: "Age", maxAge: 86400 } },
    },
  ],
};
const lock = {
  rules: [
    {
      id: "x",
      enabled: true,
      prefix: "x/",
      condition: { type: "Age", maxAgeSeconds: 86400 },
    },
  ],
};
const result = async (name: string, suffix: string) =>
  (await bucketCall("GET", name, suffix)).result as any;

async function attach(name: string) {
  const domain = `${name}.${zone}`;
  domains.push([name, domain]);
  await bucketCall("POST", name, "/domains/custom", {
    body: { domain, zoneId, enabled: true },
  });
  return domain;
}

const records = async (domain: string) =>
  (
    await api<unknown[]>("GET /zones/{zone_id}/dns_records", {
      path: { zone_id: zoneId },
      query: { "name.exact": domain },
    })
  ).result.length;

test("a bucket with CORS, lifecycle, lock, public access, local uploads and a custom domain can be deleted, and a new bucket of the name has none of them", async () => {
  const name = await make("clean");
  const defaults = {
    lifecycle: await result(name, "/lifecycle"),
    managed: await result(name, "/domains/managed"),
  };
  await setClass(name, "Standard");
  await bucketCall("PUT", name, "/cors", { body: cors });
  await bucketCall("PUT", name, "/lifecycle", { body: lifecycle });
  await bucketCall("PUT", name, "/lock", { body: lock });
  await bucketCall("PUT", name, "/domains/managed", {
    body: { enabled: true },
  });
  await bucketCall("PUT", name, "/local-uploads", { body: { enabled: true } });
  const domain = await attach(name);
  let found = 0;
  for (let i = 0; i < 20 && !(found = await records(domain)); i++)
    await wait(3);
  expect(found).toBeGreaterThan(0);

  await bucketCall("DELETE", name);
  for (let i = 0; i < 20 && (found = await records(domain)); i++) await wait(3);
  expect(found).toBe(0);

  await wait(65);
  await post({ name });
  expect((await refusal(bucketCall("GET", name, "/cors"))).code).toBe("10059");
  expect(await result(name, "/lifecycle")).toEqual(defaults.lifecycle);
  expect(await result(name, "/lock")).toEqual({ rules: [] });
  expect((await result(name, "/domains/managed")).enabled).toBe(false);
  expect((await result(name, "/domains/managed")).bucketId).not.toBe(
    defaults.managed.bucketId,
  );
  expect(await result(name, "/local-uploads")).toEqual({ enabled: false });
  expect(await result(name, "/domains/custom")).toEqual({ domains: [] });
});

test(
  "a new bucket of a deleted InfrequentAccess bucket's name is Standard",
  { tags: ["cost"] },
  async () => {
    const name = await make("reclass", { storageClass: "InfrequentAccess" });
    await bucketCall("DELETE", name);
    await wait(65);
    await post({ name });
    expect((await read(name)).storage_class).toBe("Standard");
  },
);

/** Gives a bucket every setting, and returns a read of them all. */
async function configure(name: string) {
  catalogs.push(name);
  await bucketCall("PUT", name, "/cors", { body: cors });
  await bucketCall("PUT", name, "/lifecycle", { body: lifecycle });
  await bucketCall("PUT", name, "/lock", { body: lock });
  await bucketCall("PUT", name, "/domains/managed", {
    body: { enabled: true },
  });
  await bucketCall("PUT", name, "/local-uploads", { body: { enabled: true } });
  await catalog("POST", name, "/enable");
  await attach(name);
  return async () => ({
    cors: await result(name, "/cors"),
    lifecycle: await result(name, "/lifecycle"),
    lock: await result(name, "/lock"),
    managed: await result(name, "/domains/managed"),
    local: await result(name, "/local-uploads"),
    domains: (await result(name, "/domains/custom")).domains.map(
      (d: any) => d.domain,
    ),
    catalog: (await catalog("GET", name)).result.status,
  });
}

test("a DELETE of a bucket with a notification rule is refused with 409 10034, and every configuration stays", async () => {
  const name = await make("refused");
  const queue = await makeQueue();
  const settings = await configure(name);
  await notifications("PUT", name, queue, {
    body: { rules: [{ actions: ["PutObject"] }] },
  });
  const snapshot = async () => ({
    ...(await settings()),
    rules: (await notifications("GET", name)).result.queues,
  });
  const before = await snapshot();
  expect(before.domains).toHaveLength(1);
  expect(await refusal(bucketCall("DELETE", name))).toEqual({
    status: 409,
    code: "10034",
    message: `The bucket you tried to delete (${name}) still has a notification configuration (account ${accountId}).`,
  });
  expect(await snapshot()).toEqual(before);
});

test("a DELETE of a bucket with an object is refused with 409 10008, and every configuration stays", async () => {
  const name = await make("full");
  objects.push(name);
  await putObject(name, "kept");
  const snapshot = await configure(name);
  const before = await snapshot();
  expect(before.domains).toHaveLength(1);
  expect((await refusal(bucketCall("DELETE", name))).code).toBe("10008");
  expect(await snapshot()).toEqual(before);
});
