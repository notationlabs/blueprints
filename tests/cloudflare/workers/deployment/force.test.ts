import { test, expect, beforeAll, afterAll } from "vitest";
import {
  call,
  CloudflarePreconditionError,
} from "../../../../blueprints/cloudflare/transport.ts";
import {
  accountId,
  all,
  createDeployment,
  createVersion,
  createWorker,
  deploymentsOf,
  expectError,
  failure,
  modules,
  okCode,
  removeWorkers,
  workerName,
} from "./helpers.ts";

// No blueprint has the call that puts a secret, so it is made with `call`.
// Putting a secret makes and deploys a new version. A rollback to the version
// from before the secret changed is blocked unless it is forced. The tests
// run in order.

afterAll(removeWorkers);

const name = workerName("dep-force");
let first: string;

beforeAll(async () => {
  await createWorker(name);
  first = (
    await createVersion(name, {
      ...modules(okCode),
      bindings: [{ type: "secret_text", name: "S", text: "one" }],
    })
  ).id;
});

test("putting a secret deploys a new version, in a deployment triggered by `secret`", async () => {
  await call(
    "PUT /accounts/{account_id}/workers/scripts/{script_name}/secrets",
    {
      path: { account_id: accountId, script_name: name },
      body: { name: "S", text: "two", type: "secret_text" },
    },
  );
  const [latest] = await deploymentsOf(name);
  expect(latest!.annotations).toEqual({ "workers/triggered_by": "secret" });
  expect(latest!.versions).toEqual([
    { version_id: expect.not.stringMatching(first), percentage: 100 },
  ]);
});

test("a rollback to a version from before a secret changed is refused without force, and the latest deployment stays", async () => {
  const before = await deploymentsOf(name);
  expectError(
    await failure(createDeployment(name, all(first))),
    CloudflarePreconditionError,
    {
      kind: "refused",
      code: "10220",
      status: 400,
      message:
        "A secret has changed since this version was active. If you are sure this is ok, add a ?force=true query parameter to allow the rollback. The following secrets have changed: S",
    },
  );
  expect(await deploymentsOf(name)).toEqual(before);
});

test("with force: true, the rollback is deployed", async () => {
  const { id } = await createDeployment(name, all(first), { force: true });
  const [latest] = await deploymentsOf(name);
  expect(latest!.id).toBe(id);
  expect(latest!.versions).toEqual(all(first));
});
