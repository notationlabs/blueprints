import { test, expect, beforeAll, afterAll } from "vitest";
import { CloudflareInvalidInputError } from "../../../../blueprints/cloudflare/transport.ts";
import {
  createVersion,
  createWorker,
  doBinding,
  expectError,
  failure,
  live,
  modules,
  code,
  removeWorkers,
  workerName,
} from "../helpers.ts";
import { readVersion, withBindings } from "./bindings-helpers.ts";

// A binding that names a resource which doesn't exist. The KV namespace, the
// bucket, the Workers and the store are names and ids that no resource has:
// the missing Worker and bucket names are a test Worker's name with a suffix.

const name = workerName("bindings-refs");
const host = workerName("bindings-refs-host");
const missingWorker = `${host}-missing`;
const missingBucket = `${name}-missing`;
const unknownId = "0123456789abcdef0123456789abcdef";

beforeAll(async () => {
  await createWorker(name);
  await createWorker(host);
  await createVersion(host, {
    ...modules(code("Counter")),
    exports: { Counter: live },
    bindings: [doBinding("Counter")],
  });
});

afterAll(removeWorkers);

test("a kv_namespace binding of a namespace id that the account doesn't have is refused", async () => {
  expectError(
    await failure(
      withBindings(name, [
        { type: "kv_namespace", name: "KV", namespace_id: unknownId },
      ]),
    ),
    CloudflareInvalidInputError,
    {
      kind: "invalid input",
      code: "10041",
      status: 400,
      message: `KV namespace '${unknownId}' not found. Verify the namespace exists in your account and that the namespace_id in your configuration is correct.`,
    },
  );
});

test("a kv_namespace binding of a namespace id that isn't an id is refused", async () => {
  expectError(
    await failure(
      withBindings(name, [
        { type: "kv_namespace", name: "KV", namespace_id: "not-an-id" },
      ]),
    ),
    CloudflareInvalidInputError,
    {
      kind: "invalid input",
      code: "10042",
      status: 400,
      message:
        "KV namespace 'not-an-id' is not valid. Please verify the namespace_id in your configuration.",
    },
  );
});

test("an r2_bucket binding of a bucket that doesn't exist is refused", async () => {
  expectError(
    await failure(
      withBindings(name, [
        { type: "r2_bucket", name: "BUCKET", bucket_name: missingBucket },
      ]),
    ),
    CloudflareInvalidInputError,
    {
      kind: "invalid input",
      code: "10085",
      status: 400,
      message: `R2 bucket '${missingBucket}' not found. Verify the bucket exists in your account and that the bucket_name in your configuration is correct.`,
    },
  );
});

test("a service binding to a Worker that doesn't exist is refused", async () => {
  expectError(
    await failure(
      withBindings(name, [
        { type: "service", name: "SERVICE", service: missingWorker },
      ]),
    ),
    CloudflareInvalidInputError,
    {
      kind: "invalid input",
      code: "10143",
      status: 400,
      message: `Service binding 'SERVICE' references Worker '${missingWorker}' which was not found. Verify the Worker exists in your account and that the service name in your configuration is correct.`,
    },
  );
});

test("a service binding to an entrypoint that the Worker doesn't export is accepted", async () => {
  const version = await withBindings(name, [
    { type: "service", name: "SERVICE", service: host, entrypoint: "Missing" },
  ]);
  const expected = [
    {
      type: "service",
      name: "SERVICE",
      service: host,
      entrypoint: "Missing",
      environment: "production",
    },
  ];
  expect(version.bindings).toEqual(expected);
  expect((await readVersion(name, version.id!)).bindings).toEqual(expected);
});

test("a durable_object_namespace binding to a class of a Worker that doesn't exist is refused", async () => {
  expectError(
    await failure(
      withBindings(name, [
        {
          type: "durable_object_namespace",
          name: "DO",
          class_name: "Counter",
          script_name: missingWorker,
        },
      ]),
    ),
    CloudflareInvalidInputError,
    {
      kind: "invalid input",
      code: "10061",
      status: 400,
      message: `Cannot create binding for class in script '${missingWorker}' that does not exist.`,
    },
  );
});

test("a durable_object_namespace binding to a class that the Worker doesn't host is refused", async () => {
  expectError(
    await failure(
      withBindings(name, [
        {
          type: "durable_object_namespace",
          name: "DO",
          class_name: "Missing",
          script_name: host,
        },
      ]),
    ),
    CloudflareInvalidInputError,
    {
      kind: "invalid input",
      code: "10061",
      status: 400,
      message: `Cannot create binding for class 'Missing' that is not exported by script '${host}'.`,
    },
  );
});

test("a secrets_store_secret binding of a store that the account doesn't have is refused", async () => {
  expectError(
    await failure(
      withBindings(name, [
        {
          type: "secrets_store_secret",
          name: "S",
          store_id: unknownId,
          secret_name: "s",
        },
      ]),
    ),
    CloudflareInvalidInputError,
    {
      kind: "invalid input",
      code: "10182",
      status: 400,
      message: `Secrets Store binding 'S' references store '${unknownId}' and secret 's' which were not found. Verify the store and secret exist in your account and that the store_id and secret_name in your configuration are correct.`,
    },
  );
});
