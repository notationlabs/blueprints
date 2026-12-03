import { test, expect, afterAll } from "vitest";
import { call } from "../../../../blueprints/cloudflare/transport.ts";
import {
  createBucket,
  getBucket,
  putBucket,
  updateBucket,
} from "../../../../blueprints/cloudflare/r2/bucket.ts";
import { accountId, bucketName, failure, removeBucket } from "./helpers.js";

const created: string[] = [];

afterAll(async () => {
  for (const name of created) await removeBucket(name);
});

// The transport sends a JSON body, so object uploads use fetch directly.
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

const BUCKET = "/accounts/{account_id}/r2/buckets/{bucket_name}";

const on = (bucket_name: string) => ({ account_id: accountId, bucket_name });

// Sends a storage class header that the types refuse, or none.
function patchStorageClass(name: string, storageClass?: string) {
  return call(`PATCH ${BUCKET}`, {
    path: on(name),
    header: { "cf-r2-storage-class": storageClass },
  });
}

const invalidStorageClass = {
  code: 10062,
  message: "The storage class specified is not valid.",
};

test("a bucket created with InfrequentAccess reports it on create and GET", async () => {
  const name = bucketName("sc-create");
  created.push(name);

  const bucket = await createBucket({
    account_id: accountId,
    name,
    storageClass: "InfrequentAccess",
  });
  expect(bucket.result.storage_class).toBe("InfrequentAccess");

  const read = await getBucket(on(name));
  expect(read.result.storage_class).toBe("InfrequentAccess");
});

test("PATCH changes the storage class, refuses bad headers, and sets the class of new objects", async () => {
  const name = bucketName("sc-patch");
  created.push(name);
  const create = await createBucket({
    account_id: accountId,
    name,
    storageClass: "InfrequentAccess",
  });

  const before = await putObject(name, "before.txt");
  expect(before.status).toBe(200);
  expect(before.body.result.storage_class).toBe("InfrequentAccess");

  const patched = await updateBucket({
    ...on(name),
    "cf-r2-storage-class": "Standard",
  });
  expect(patched.result).toEqual({
    name,
    creation_date: create.result.creation_date,
    location: create.result.location,
    storage_class: "Standard",
    jurisdiction: "default",
  });
  const afterPatch = await getBucket(on(name));
  expect(afterPatch.result.storage_class).toBe("Standard");

  for (const value of [undefined, "Glacier", "standard"]) {
    const refused = await failure(patchStorageClass(name, value));
    expect(refused.status).toBe(400);
    expect(refused.body).toMatchObject({ errors: [invalidStorageClass] });
  }
  const afterRefusals = await getBucket(on(name));
  expect(afterRefusals.result.storage_class).toBe("Standard");

  const standard = await putObject(name, "standard.txt");
  expect(standard.body.result.storage_class).toBe("Standard");

  await updateBucket({
    ...on(name),
    "cf-r2-storage-class": "InfrequentAccess",
  });
  const after = await putObject(name, "after.txt");
  expect(after.body.result.storage_class).toBe("InfrequentAccess");

  const list = await call(`GET ${BUCKET}/objects`, { path: on(name) });
  const classes = Object.fromEntries(
    (list.result as { key: string; storage_class: string }[]).map((o) => [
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
    const res = await failure(
      call("POST /accounts/{account_id}/r2/buckets", {
        path: { account_id: accountId },
        body: { name, storageClass },
      }),
    );
    expect(res.status).toBe(400);
    // The body is valid JSON; the refusal names the JSON, not the storage class.
    expect(res.body).toMatchObject({
      errors: [
        { code: 10040, message: "The JSON you provided was not well formed." },
      ],
    });
    expect((await failure(getBucket(on(name)))).status).toBe(404);
  }
});

test("PUT by name with cf-r2-storage-class creates a bucket with that class", async () => {
  const name = bucketName("sc-put");
  created.push(name);
  const res = await putBucket({
    ...on(name),
    "cf-r2-storage-class": "InfrequentAccess",
  });
  expect(res.result).toMatchObject({
    name,
    storage_class: "InfrequentAccess",
    jurisdiction: "default",
  });
  expect(Object.keys(res.result).sort()).toEqual([
    "creation_date",
    "jurisdiction",
    "location",
    "name",
    "storage_class",
  ]);
  const read = await getBucket(on(name));
  expect(read.result.storage_class).toBe("InfrequentAccess");
});

test("PATCH on a bucket that does not exist is refused with 404", async () => {
  const res = await failure(
    updateBucket({
      ...on(bucketName("sc-none")),
      "cf-r2-storage-class": "Standard",
    }),
  );
  expect(res.status).toBe(404);
  expect(res.body).toMatchObject({
    errors: [{ code: 10006, message: "The specified bucket does not exist." }],
  });
});
