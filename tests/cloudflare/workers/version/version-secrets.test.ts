import { test, expect, beforeAll, afterAll } from "vitest";
import {
  call,
  CloudflareError,
  CloudflareInvalidInputError,
} from "../../../../blueprints/cloudflare/transport.ts";
import {
  accountId,
  COMPATIBILITY_DATE,
  createVersion,
  createWorker,
  expectError,
  failure,
  latestVersion,
  modules,
  okCode,
  removeWorkers,
  workerName,
  workers,
} from "../helpers.ts";

// No blueprint has the call that puts a secret, so it is made with `call`.
// Each version lists all of its bindings, and a secret is a `secret_text`
// binding, so a version that leaves a secret out removes it. The tests run in
// order.

const name = workerName("secrets");
const source = okCode;
const secrets = "/accounts/{account_id}/workers/scripts/{script_name}/secrets";
const onScript = { path: { account_id: accountId, script_name: name } };

const secretNames = async () =>
  (
    await workers.listScriptSecrets({
      account_id: accountId,
      script_name: name,
    })
  )
    .map((secret) => secret.name)
    .sort();

const putSecret = (secretName: string, text: string) =>
  call(`PUT ${secrets}`, {
    ...onScript,
    body: { name: secretName, text, type: "secret_text" },
  });

const plain = (text: string) => ({ type: "plain_text", name: "P", text });

beforeAll(async () => {
  await createWorker(name);
  await createVersion(name, {
    ...modules(source),
    bindings: [plain("1"), { type: "secret_text", name: "S", text: "s" }],
  });
});

afterAll(removeWorkers);

test("putting a secret makes a version with the last version's bindings and the secret", async () => {
  await putSecret("T", "t");
  expect((await latestVersion(name)).bindings).toEqual([
    { type: "plain_text", name: "P", text: "1" },
    { type: "secret_text", name: "S" },
    { type: "secret_text", name: "T" },
  ]);
});

// The client sends only the names that the blueprint lists, and it doesn't
// list `keep_bindings`, so the version is created with `call`. Its error
// matches no entry, as `call` isn't given the blueprint's errors.
test("a version can't keep secrets with keep_bindings", async () => {
  expectError(
    await failure(
      call("POST /accounts/{account_id}/workers/workers/{worker_id}/versions", {
        path: { account_id: accountId, worker_id: name },
        body: {
          compatibility_date: COMPATIBILITY_DATE,
          ...modules(source),
          bindings: [plain("2")],
          keep_bindings: ["secret_text"],
        },
      }),
    ),
    CloudflareError,
    {
      kind: "invalid input",
      code: "10221",
      status: 400,
      message:
        "Binding values cannot be inherited between versions using keep_bindings. Use 'inherit' binding type to inherit individual bindings by name instead.",
    },
  );
});

test("an inherit binding keeps a secret by name, and a secret that the version leaves out is removed", async () => {
  const version = await createVersion(name, {
    ...modules(source),
    bindings: [plain("3"), { type: "inherit", name: "S" }],
  });
  expect(version.bindings).toEqual([
    { type: "plain_text", name: "P", text: "3" },
    { type: "secret_text", name: "S" },
  ]);
  expect(await secretNames()).toEqual(["S"]);
});

test("a version that leaves out every secret removes them all", async () => {
  await createVersion(name, { ...modules(source), bindings: [plain("4")] });
  expect(await secretNames()).toEqual([]);
});

test("an inherit binding of a name that the last version doesn't have is refused", async () => {
  const error = await failure(
    createVersion(name, {
      ...modules(source),
      bindings: [plain("5"), { type: "inherit", name: "S" }],
    }),
  );
  expectError(error, CloudflareInvalidInputError, {
    kind: "invalid input",
    code: "10057",
    status: 400,
    message:
      "inherit binding 'S' is invalid: version '{version_id}' does not have binding named 'S'",
  });
});
