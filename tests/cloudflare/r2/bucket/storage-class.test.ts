import { test, expect, afterAll } from "vitest";
import { accountId, api, bucketName, client, deleteBucket } from "./helpers.js";

const created: string[] = [];

afterAll(async () => {
  for (const name of created) await deleteBucket(name);
});

// The helper's `api` sends a JSON body, so object uploads use fetch directly.
async function putObject(bucket: string, key: string) {
  const response = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}/r2/buckets/${bucket}/objects/${encodeURIComponent(key)}`,
    {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}`,
        "Content-Type": "text/plain",
      },
      body: "x",
    },
  );
  return {
    status: response.status,
    body: (await response.json()) as { result: { storage_class: string } },
  };
}

function patchStorageClass(name: string, storageClass?: string) {
  return api("PATCH", `/${name}`, {
    headers:
      storageClass === undefined ? {} : { "cf-r2-storage-class": storageClass },
  });
}

const invalidStorageClass = {
  code: 10062,
  message: "The storage class specified is not valid.",
};

test("a bucket created with InfrequentAccess reports it on create and GET", async () => {
  const name = bucketName("sc-create");
  created.push(name);

  const bucket = await client.r2.buckets.create({
    account_id: accountId,
    name,
    storageClass: "InfrequentAccess",
  });
  expect(bucket.storage_class).toBe("InfrequentAccess");

  const read = await client.r2.buckets.get(name, { account_id: accountId });
  expect(read.storage_class).toBe("InfrequentAccess");
});

test("PATCH changes the storage class, refuses bad headers, and sets the class of new objects", async () => {
  const name = bucketName("sc-patch");
  created.push(name);
  const create = await api("POST", "", {
    body: { name, storageClass: "InfrequentAccess" },
  });
  expect(create.status).toBe(200);

  const before = await putObject(name, "before.txt");
  expect(before.status).toBe(200);
  expect(before.body.result.storage_class).toBe("InfrequentAccess");

  const patched = await patchStorageClass(name, "Standard");
  expect(patched.status).toBe(200);
  expect(patched.body.result).toEqual({
    name,
    creation_date: create.body.result.creation_date,
    location: create.body.result.location,
    storage_class: "Standard",
    jurisdiction: "default",
  });
  const afterPatch = await api("GET", `/${name}`);
  expect(afterPatch.body.result.storage_class).toBe("Standard");

  for (const value of [undefined, "Glacier", "standard"]) {
    const refused = await patchStorageClass(name, value);
    expect(refused.status).toBe(400);
    expect(refused.body.errors).toEqual([invalidStorageClass]);
  }
  const afterRefusals = await api("GET", `/${name}`);
  expect(afterRefusals.body.result.storage_class).toBe("Standard");

  const standard = await putObject(name, "standard.txt");
  expect(standard.body.result.storage_class).toBe("Standard");

  expect((await patchStorageClass(name, "InfrequentAccess")).status).toBe(200);
  const after = await putObject(name, "after.txt");
  expect(after.body.result.storage_class).toBe("InfrequentAccess");

  const list = await api("GET", `/${name}/objects`);
  const classes = Object.fromEntries(
    (list.body.result as { key: string; storage_class: string }[]).map((o) => [
      o.key,
      o.storage_class,
    ]),
  );
  expect(classes).toEqual({
    "before.txt": "InfrequentAccess",
    "standard.txt": "Standard",
    "after.txt": "InfrequentAccess",
  });
});

test("create refuses a storageClass outside Standard and InfrequentAccess", async () => {
  for (const storageClass of ["Glacier", "standard", "STANDARD_IA"]) {
    const name = bucketName("sc-bad");
    created.push(name);
    const res = await api("POST", "", { body: { name, storageClass } });
    expect(res.status).toBe(400);
    // The body is valid JSON; the refusal names the JSON, not the storage class.
    expect(res.body.errors).toEqual([
      { code: 10040, message: "The JSON you provided was not well formed." },
    ]);
    expect((await api("GET", `/${name}`)).status).toBe(404);
  }
});

test("PUT by name with cf-r2-storage-class creates a bucket with that class", async () => {
  const name = bucketName("sc-put");
  created.push(name);
  const res = await api("PUT", `/${name}`, {
    headers: { "cf-r2-storage-class": "InfrequentAccess" },
  });
  expect(res.status).toBe(200);
  expect(res.body.result).toMatchObject({
    name,
    storage_class: "InfrequentAccess",
    jurisdiction: "default",
  });
  expect(Object.keys(res.body.result).sort()).toEqual([
    "creation_date",
    "jurisdiction",
    "location",
    "name",
    "storage_class",
  ]);
  const read = await api("GET", `/${name}`);
  expect(read.body.result.storage_class).toBe("InfrequentAccess");
});

test("PATCH on a bucket that does not exist is refused with 404", async () => {
  const res = await patchStorageClass(bucketName("sc-none"), "Standard");
  expect(res.status).toBe(404);
  expect(res.body.errors).toEqual([
    { code: 10006, message: "The specified bucket does not exist." },
  ]);
});
