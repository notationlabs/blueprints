import { test, expect, afterAll } from "vitest";
import {
  call,
  CloudflareInvalidInputError,
  CloudflareNotFoundError,
} from "../../../../blueprints/cloudflare/transport.ts";
import {
  accountId,
  bucketName,
  expectError,
  failure,
  putObject,
  r2,
  removeBucket,
} from "./helpers";

const created: string[] = [];

afterAll(async () => {
  for (const name of created) await removeBucket(name);
});

const BUCKET = "/accounts/{account_id}/r2/buckets/{bucket_name}";

const on = (bucket_name: string) => ({ account_id: accountId, bucket_name });

// Sends a storage class header that the types refuse, or none.
function patchStorageClass(name: string, storageClass?: string) {
  return r2.updateBucket({
    ...on(name),
    "cf-r2-storage-class": storageClass,
  } as never);
}

const invalidStorageClass = {
  kind: "invalid input",
  code: "10062",
  status: 400,
  message: "The storage class specified is not valid.",
};

test(
  "a bucket created with InfrequentAccess reports it on create and GET",
  { tags: ["cost"] },
  async () => {
    const name = bucketName("sc-create");
    created.push(name);

    const bucket = await r2.createBucket({
      account_id: accountId,
      name,
      storageClass: "InfrequentAccess",
    });
    expect(bucket.storage_class).toBe("InfrequentAccess");

    const read = await r2.getBucket(on(name));
    expect(read.storage_class).toBe("InfrequentAccess");
  },
);

test(
  "PATCH changes the storage class, refuses bad headers, and sets the class of new objects",
  { tags: ["cost"] },
  async () => {
    const name = bucketName("sc-patch");
    created.push(name);
    const create = await r2.createBucket({
      account_id: accountId,
      name,
      storageClass: "InfrequentAccess",
    });

    const before = await putObject(name, "before.txt", "x");
    expect(before.result.storage_class).toBe("InfrequentAccess");

    const patched = await r2.updateBucket({
      ...on(name),
      "cf-r2-storage-class": "Standard",
    });
    expect(patched).toEqual({
      name,
      creation_date: create.creation_date,
      location: create.location,
      storage_class: "Standard",
      jurisdiction: "default",
    });
    const afterPatch = await r2.getBucket(on(name));
    expect(afterPatch.storage_class).toBe("Standard");

    for (const value of [undefined, "Glacier", "standard"]) {
      expectError(
        await failure(patchStorageClass(name, value)),
        CloudflareInvalidInputError,
        invalidStorageClass,
      );
    }
    const afterRefusals = await r2.getBucket(on(name));
    expect(afterRefusals.storage_class).toBe("Standard");

    const standard = await putObject(name, "standard.txt", "x");
    expect(standard.result.storage_class).toBe("Standard");

    await r2.updateBucket({
      ...on(name),
      "cf-r2-storage-class": "InfrequentAccess",
    });
    const after = await putObject(name, "after.txt", "x");
    expect(after.result.storage_class).toBe("InfrequentAccess");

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
  },
);

test("create refuses a storageClass outside Standard and InfrequentAccess", async () => {
  for (const storageClass of ["Glacier", "standard", "STANDARD_IA"]) {
    const name = bucketName("sc-bad");
    created.push(name);
    const res = await failure(
      r2.createBucket({ account_id: accountId, name, storageClass } as never),
    );
    // The body is valid JSON; the refusal names the JSON, not the storage class.
    expectError(res, CloudflareInvalidInputError, {
      kind: "invalid input",
      code: "10040",
      status: 400,
      message: "The JSON you provided was not well formed.",
    });
    expect(await failure(r2.getBucket(on(name)))).toBeInstanceOf(
      CloudflareNotFoundError,
    );
  }
});

test(
  "PUT by name with cf-r2-storage-class creates a bucket with that class",
  { tags: ["cost"] },
  async () => {
    const name = bucketName("sc-put");
    created.push(name);
    const res = await r2.putBucket({
      ...on(name),
      "cf-r2-storage-class": "InfrequentAccess",
    });
    expect(res).toMatchObject({
      name,
      storage_class: "InfrequentAccess",
      jurisdiction: "default",
    });
    expect(Object.keys(res).sort()).toEqual([
      "creation_date",
      "jurisdiction",
      "location",
      "name",
      "storage_class",
    ]);
    const read = await r2.getBucket(on(name));
    expect(read.storage_class).toBe("InfrequentAccess");
  },
);

test("PATCH on a bucket that does not exist is refused with 404", async () => {
  const res = await failure(
    r2.updateBucket({
      ...on(bucketName("sc-none")),
      "cf-r2-storage-class": "Standard",
    }),
  );
  expectError(res, CloudflareNotFoundError, {
    kind: "not found",
    code: "10006",
    status: 404,
    message: "The specified bucket does not exist.",
  });
});
