import { test, expect, beforeAll, afterAll } from "vitest";
import { CloudflareInvalidInputError } from "../../../../blueprints/cloudflare/transport.ts";
import {
  accountId,
  createWorker,
  expectError,
  failure,
  removeWorkers,
  workerName,
  workers,
} from "../helpers.ts";
import { readVersion, withBindings } from "./bindings-helpers.ts";
import { eventually, versionIds } from "./core-helpers.ts";

// Each binding must have a type, and each kind of binding has members that it
// must have. A version whose binding leaves one out is refused, except a json
// binding without `json`.

const name = workerName("bindings-required");
const unknownStore = "0123456789abcdef0123456789abcdef";

beforeAll(() => createWorker(name));

afterAll(removeWorkers);

const missingType = {
  kind: "invalid input",
  code: "100320",
  status: 400,
  message:
    "Binding '{name}' is missing a type property or the type is not a string.",
};

test("createVersion refuses a binding without type, and creates no version", async () => {
  const worker = workerName("bindings-typeless");
  await createWorker(worker);
  for (const binding of [
    { name: "P", text: "x" },
    { name: "KV", namespace_id: unknownStore },
  ]) {
    expectError(
      await failure(withBindings(worker, [binding])),
      CloudflareInvalidInputError,
      {
        ...missingType,
        message: `Binding '${binding.name}' is missing a type property or the type is not a string.`,
      },
    );
  }
  expect(await versionIds(worker)).toEqual([]);
});

test("patchLatestVersion refuses a binding without type, and leaves the latest version as it is", async () => {
  const worker = workerName("bindings-typeless-patch");
  await createWorker(worker);
  const base = await withBindings(worker, [
    { type: "plain_text", name: "P", text: "1" },
  ]);
  await eventually(async () =>
    expect(
      (
        await workers.getLatestVersion({
          account_id: accountId,
          worker_id: worker,
        })
      ).id,
    ).toBe(base.id),
  );
  expectError(
    await failure(
      workers.patchLatestVersion({
        account_id: accountId,
        worker_id: worker,
        bindings: [{ name: "P", text: "2" }],
      } as never),
    ),
    CloudflareInvalidInputError,
    {
      ...missingType,
      message:
        "Binding 'P' is missing a type property or the type is not a string.",
    },
  );
  expect(await versionIds(worker)).toEqual([base.id]);
  expect((await readVersion(worker, base.id!)).bindings).toEqual([
    { type: "plain_text", name: "P", text: "1" },
  ]);
});

const missingMember = {
  kind: "invalid input",
  code: "10021",
  status: 400,
  message: "binding {name} of type {type} must have a {member} specified",
};

const missingText = {
  kind: "invalid input",
  code: "10021",
  status: 400,
  message: "invalid or missing text property for binding {name}",
};

test("a plain_text binding without text is refused", async () => {
  expectError(
    await failure(withBindings(name, [{ type: "plain_text", name: "P" }])),
    CloudflareInvalidInputError,
    {
      ...missingText,
      message: "invalid or missing text property for binding P",
    },
  );
});

test("a secret_text binding without text is refused", async () => {
  expectError(
    await failure(withBindings(name, [{ type: "secret_text", name: "T" }])),
    CloudflareInvalidInputError,
    {
      ...missingText,
      message: "invalid or missing text property for binding T",
    },
  );
});

test("a kv_namespace binding without namespace_id is refused", async () => {
  expectError(
    await failure(withBindings(name, [{ type: "kv_namespace", name: "KV" }])),
    CloudflareInvalidInputError,
    {
      ...missingMember,
      message:
        "binding KV of type kv_namespace must have a namespace_id specified",
    },
  );
});

test("an r2_bucket binding without bucket_name is refused", async () => {
  expectError(
    await failure(withBindings(name, [{ type: "r2_bucket", name: "BUCKET" }])),
    CloudflareInvalidInputError,
    {
      ...missingMember,
      message:
        "binding BUCKET of type r2_bucket must have a bucket_name specified",
    },
  );
});

test("a durable_object_namespace binding without class_name or namespace_id is refused", async () => {
  expectError(
    await failure(
      withBindings(name, [
        { type: "durable_object_namespace", name: "DO", script_name: name },
      ]),
    ),
    CloudflareInvalidInputError,
    {
      ...missingMember,
      message:
        "binding DO of type durable_object_namespace must have a class_name or namespace_id specified",
    },
  );
});

test("a service binding without service is refused as a binding to a Worker named ''", async () => {
  expectError(
    await failure(withBindings(name, [{ type: "service", name: "SERVICE" }])),
    CloudflareInvalidInputError,
    {
      kind: "invalid input",
      code: "10143",
      status: 400,
      message:
        "Service binding 'SERVICE' references Worker '' which was not found. Verify the Worker exists in your account and that the service name in your configuration is correct.",
    },
  );
});

test("a secrets_store_secret binding without store_id is refused", async () => {
  expectError(
    await failure(
      withBindings(name, [
        { type: "secrets_store_secret", name: "S", secret_name: "s" },
      ]),
    ),
    CloudflareInvalidInputError,
    {
      kind: "invalid input",
      code: "10178",
      status: 400,
      message:
        "Missing required store_id parameter(s) on Secrets Store binding.",
    },
  );
});

test("a secrets_store_secret binding without secret_name is refused", async () => {
  expectError(
    await failure(
      withBindings(name, [
        { type: "secrets_store_secret", name: "S", store_id: unknownStore },
      ]),
    ),
    CloudflareInvalidInputError,
    {
      kind: "invalid input",
      code: "10178",
      status: 400,
      message:
        "Missing required secret_name parameter(s) on Secrets Store binding.",
    },
  );
});

test("a json binding without json is accepted, with json null", async () => {
  const version = await withBindings(name, [{ type: "json", name: "J" }]);
  const expected = [{ type: "json", name: "J", json: null }];
  expect(version.bindings).toEqual(expected);
  expect((await readVersion(name, version.id!)).bindings).toEqual(expected);
});
