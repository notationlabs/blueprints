import { test, expect, beforeAll, afterAll } from "vitest";
import {
  CloudflareNotFoundError,
  CloudflarePreconditionError,
} from "../../../../blueprints/cloudflare/transport.ts";
import {
  all,
  createDeployment,
  createVersion,
  createWorker,
  deleteDeployment,
  deploymentsOf,
  expectError,
  failure,
  getDeployment,
  modules,
  okCode,
  removeWorkers,
  workerName,
} from "./helpers.ts";

afterAll(removeWorkers);

const name = workerName("dep-delete");
let older: string, latest: string;

beforeAll(async () => {
  await createWorker(name);
  const version = await createVersion(name, modules(okCode), {
    deploy: false,
  });
  older = (await createDeployment(name, all(version.id))).id;
  latest = (await createDeployment(name, all(version.id))).id;
});

test("deleting an older deployment removes it", async () => {
  expect(await deleteDeployment(name, older)).toBeNull();
  expectError(
    await failure(getDeployment(name, older)),
    CloudflareNotFoundError,
    {
      kind: "not found",
      code: "10336",
      status: 404,
      message: "This deployment does not exist on your Worker.",
    },
  );
  expect((await deploymentsOf(name)).map((d) => d.id)).toEqual([latest]);
});

test("deleting the latest deployment is refused, and the deployment stays", async () => {
  expectError(
    await failure(deleteDeployment(name, latest)),
    CloudflarePreconditionError,
    {
      kind: "refused",
      code: "10338",
      status: 409,
      message:
        "The latest (and currently active) deployment cannot be deleted.",
    },
  );
  expect((await getDeployment(name, latest)).id).toBe(latest);
});
