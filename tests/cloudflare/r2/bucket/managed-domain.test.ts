import { setTimeout as sleep } from "node:timers/promises";
import { test, expect, afterAll } from "vitest";
import {
  accountId,
  api,
  bucketName,
  client,
  deleteBucket,
  type Jurisdiction,
} from "./helpers";

const created: [string, Jurisdiction][] = [];

afterAll(async () => {
  for (const [name, jurisdiction] of created) {
    await deleteBucket(name, jurisdiction);
  }
});

const notWellFormed = {
  status: 400,
  body: {
    success: false,
    errors: [
      { code: 10040, message: "The JSON you provided was not well formed." },
    ],
    messages: [],
    result: null,
  },
};

const noSuchBucket = {
  status: 404,
  body: {
    success: false,
    errors: [{ code: 10006, message: "The specified bucket does not exist." }],
    messages: [],
    result: null,
  },
};

// Fetches the object over the r2.dev domain until `done` accepts the status,
// for up to 60 s. Returns the last status and the seconds it took.
async function pollPublic(
  url: string,
  done: (status: number) => boolean,
): Promise<{ status: number; seconds: number }> {
  const start = Date.now();
  for (;;) {
    const response = await fetch(url);
    await response.arrayBuffer();
    const seconds = (Date.now() - start) / 1000;
    if (done(response.status) || seconds > 60) {
      return { status: response.status, seconds };
    }
    await sleep(2000);
  }
}

test("the r2.dev domain of a bucket is off by default and a PUT turns it on and off", async () => {
  const name = bucketName("mdom");
  await client.r2.buckets.create({ account_id: accountId, name });
  created.push([name, "default"]);

  const initial = await client.r2.buckets.domains.managed.list(name, {
    account_id: accountId,
  });
  expect(initial.enabled).toBe(false);
  expect(initial.bucketId).toMatch(/^[0-9a-f]{32}$/);
  expect(initial.domain).toBe(`pub-${initial.bucketId}.r2.dev`);

  await client.r2.buckets.objects.upload("hello.txt", "hello", {
    account_id: accountId,
    bucket_name: name,
  });
  const url = `https://${initial.domain}/hello.txt`;
  const before = await fetch(url);
  await before.arrayBuffer();
  expect(before.status).toBe(401);

  const enabled = await api("PUT", `/${name}/domains/managed`, {
    body: { enabled: true },
  });
  expect(enabled).toEqual({
    status: 200,
    body: {
      success: true,
      errors: [],
      messages: [],
      result: {
        enabled: true,
        bucketId: initial.bucketId,
        domain: initial.domain,
      },
    },
  });
  // The next GET already shows the change.
  const afterEnable = await client.r2.buckets.domains.managed.list(name, {
    account_id: accountId,
  });
  expect(afterEnable).toEqual({
    enabled: true,
    bucketId: initial.bucketId,
    domain: initial.domain,
  });

  const on = await pollPublic(url, (status) => status === 200);
  console.log(`public access on after ${on.seconds}s`);
  expect(on.status).toBe(200);

  const disabled = await client.r2.buckets.domains.managed.update(name, {
    account_id: accountId,
    enabled: false,
  });
  expect(disabled).toEqual({
    enabled: false,
    bucketId: initial.bucketId,
    domain: initial.domain,
  });
  const afterDisable = await client.r2.buckets.domains.managed.list(name, {
    account_id: accountId,
  });
  expect(afterDisable.enabled).toBe(false);

  const off = await pollPublic(url, (status) => status !== 200);
  console.log(`public access off after ${off.seconds}s`);
  expect(off.status).toBe(401);

  // A missing `enabled` and a string `enabled` get the same refusal.
  expect(await api("PUT", `/${name}/domains/managed`, { body: {} })).toEqual(
    notWellFormed,
  );
  expect(
    await api("PUT", `/${name}/domains/managed`, { body: { enabled: "yes" } }),
  ).toEqual(notWellFormed);
  const afterRefusals = await client.r2.buckets.domains.managed.list(name, {
    account_id: accountId,
  });
  expect(afterRefusals.enabled).toBe(false);
});

test("the r2.dev domain of an eu bucket is read and changed with the eu header", async () => {
  const name = bucketName("mdom-eu");
  await client.r2.buckets.create({
    account_id: accountId,
    name,
    "cf-r2-jurisdiction": "eu",
  });
  created.push([name, "eu"]);
  const headers = { "cf-r2-jurisdiction": "eu" };

  const initial = await api("GET", `/${name}/domains/managed`, { headers });
  expect(initial.status).toBe(200);
  expect(initial.body.result.enabled).toBe(false);
  const { bucketId, domain } = initial.body.result;
  // The domain has the same form as in the default jurisdiction.
  expect(domain).toBe(`pub-${bucketId}.r2.dev`);

  expect(await api("GET", `/${name}/domains/managed`)).toEqual(noSuchBucket);

  const enabled = await api("PUT", `/${name}/domains/managed`, {
    body: { enabled: true },
    headers,
  });
  expect(enabled.status).toBe(200);
  expect(enabled.body.result).toEqual({ enabled: true, bucketId, domain });
  const afterEnable = await api("GET", `/${name}/domains/managed`, { headers });
  expect(afterEnable.body.result.enabled).toBe(true);

  const disabled = await api("PUT", `/${name}/domains/managed`, {
    body: { enabled: false },
    headers,
  });
  expect(disabled.status).toBe(200);
  expect(disabled.body.result).toEqual({ enabled: false, bucketId, domain });
});

test("the r2.dev domain of a bucket that doesn't exist is refused with 404", async () => {
  const name = bucketName("mdom-none");
  expect(await api("GET", `/${name}/domains/managed`)).toEqual(noSuchBucket);
  expect(
    await api("PUT", `/${name}/domains/managed`, { body: { enabled: true } }),
  ).toEqual(noSuchBucket);
});
