import { test, expect, beforeAll, afterAll } from "vitest";
import {
  call,
  CloudflareInvalidInputError,
} from "../../../../blueprints/cloudflare/transport.ts";
import {
  accountId,
  createVersion,
  createWorker,
  expectError,
  failure,
  modules,
  okCode,
  removeWorkers,
  workerName,
  workers,
} from "../helpers.ts";

// Notation bundles a Worker whose default export is a `WorkerEntrypoint`
// class with only RPC methods. These tests find which main modules the
// provider refuses with 10068, and which way of exporting that class it
// accepts.

const worker = workerName("handlers");

const imports = `import { WorkerEntrypoint } from "cloudflare:workers";`;
const rpcOnly = `class Github extends WorkerEntrypoint { async someMethod() { return 1 } }`;
const rpcDefault = `${imports}\n${rpcOnly}\nexport { Github as default };`;

const noHandlers = {
  kind: "invalid input",
  code: "10068",
  status: 400,
  message:
    "The uploaded script has no registered event handlers. Please visit the following website for more information: https://developers.cloudflare.com/workers/runtime-apis/handlers/.",
};

beforeAll(() => createWorker(worker));

afterAll(removeWorkers);

function upload(source: string, body: Record<string, unknown> = {}) {
  return createVersion(
    worker,
    { ...modules(source), ...body },
    { deploy: false },
  );
}

const SCRIPT = "/accounts/{account_id}/workers/scripts/{script_name}";

/** Uploads the module through the scripts API, to a `bp-` script. */
function putScript(script: string, source: string) {
  return call(`PUT ${SCRIPT}`, {
    path: { account_id: accountId, script_name: script },
    part: {
      metadata: JSON.stringify({
        main_module: "index.mjs",
        compatibility_date: "2025-08-06",
      }),
      "index.mjs": new File([source], "index.mjs", {
        type: "application/javascript+module",
      }),
    },
  });
}

test.each(["2023-01-01", "2024-04-03", "2025-08-06", "2026-12-01"])(
  "a default export of a WorkerEntrypoint class with only RPC methods is refused, with compatibility_date %s",
  async (date) => {
    expectError(
      await failure(upload(rpcDefault, { compatibility_date: date })),
      CloudflareInvalidInputError,
      noHandlers,
    );
  },
);

test.each([
  ["an empty object", `export default {}`],
  [
    "an object with only a method that isn't a handler",
    `export default { someMethod() { return 1 } }`,
  ],
  [
    "an RPC-only class beside a named export that is neither a function nor a class",
    `${imports}\n${rpcOnly}\nexport const x = 1;\nexport { Github as default };`,
  ],
])("a default export of %s is refused", async (_, source) => {
  expectError(
    await failure(upload(source)),
    CloudflareInvalidInputError,
    noHandlers,
  );
});

test.each([
  ["the default export", { default: { type: "worker" } }],
  ["the class", { Github: { type: "worker" } }],
])("declaring %s in exports doesn't stop the refusal", async (_, exports) => {
  expectError(
    await failure(upload(rpcDefault, { exports })),
    CloudflareInvalidInputError,
    noHandlers,
  );
});

test("nodejs_compat doesn't stop the refusal", async () => {
  expectError(
    await failure(
      upload(rpcDefault, { compatibility_flags: ["nodejs_compat"] }),
    ),
    CloudflareInvalidInputError,
    noHandlers,
  );
});

test.each([
  [
    "the RPC-only class exported by name as well as by default",
    `${imports}\n${rpcOnly}\nexport { Github as default, Github };`,
  ],
  [
    "the RPC-only class exported by name and no default export",
    `${imports}\nexport ${rpcOnly}`,
  ],
  [
    "the RPC-only default export beside a named RPC-only class",
    `${imports}\n${rpcOnly}\nexport class Other extends WorkerEntrypoint { async other() { return 1 } }\nexport { Github as default };`,
  ],
  [
    "the RPC-only default export beside a named function",
    `${imports}\n${rpcOnly}\nexport function helper() { return 1 }\nexport { Github as default };`,
  ],
  [
    "a default WorkerEntrypoint class with a fetch method",
    `${imports}\nclass Github extends WorkerEntrypoint { async someMethod() { return 1 } fetch() { return new Response("ok") } }\nexport { Github as default };`,
  ],
  [
    "a default WorkerEntrypoint class with a scheduled method",
    `${imports}\nclass Github extends WorkerEntrypoint { async someMethod() { return 1 } scheduled() {} }\nexport { Github as default };`,
  ],
  [
    "a plain object default export with fetch",
    `export default { fetch() { return new Response("ok") } }`,
  ],
])("a version with %s is accepted", async (_, source) => {
  const version = await upload(source);
  expect(version.id).toEqual(expect.any(String));
});

test("the scripts API refuses the RPC-only default export and accepts the class exported by name as well", async () => {
  const refused = workerName("handlers-script");
  const error = await failure(putScript(refused, rpcDefault));
  expect([error.status, error.code, error.message]).toEqual([
    noHandlers.status,
    noHandlers.code,
    noHandlers.message,
  ]);

  const accepted = workerName("handlers-script");
  await putScript(
    accepted,
    `${imports}\n${rpcOnly}\nexport { Github as default, Github };`,
  );
  await call(`DELETE ${SCRIPT}`, {
    path: { account_id: accountId, script_name: accepted },
    query: { force: true },
  });
});

test("a PATCH of the latest version whose modules have an RPC-only default export is refused", async () => {
  const patched = workerName("handlers-patch");
  await createWorker(patched);
  await createVersion(patched, modules(okCode));
  expectError(
    await failure(
      workers.patchLatestVersion({
        account_id: accountId,
        worker_id: patched,
        ...modules(rpcDefault),
      } as never),
    ),
    CloudflareInvalidInputError,
    noHandlers,
  );
});
