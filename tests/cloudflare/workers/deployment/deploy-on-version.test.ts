import { test, expect, afterAll } from "vitest";
import {
  createVersion,
  createWorker,
  deploymentsOf,
  modules,
  okCode,
  removeWorkers,
  workerName,
} from "./helpers.ts";

afterAll(removeWorkers);

test("createVersion with deploy=true creates a deployment of the version at 100%, triggered by `deployment`", async () => {
  const name = workerName("dep-on-version");
  await createWorker(name);
  const version = await createVersion(name, modules(okCode));
  expect(await deploymentsOf(name)).toEqual([
    {
      id: expect.any(String),
      source: "api",
      strategy: "percentage",
      versions: [{ version_id: version.id, percentage: 100 }],
      annotations: { "workers/triggered_by": "deployment" },
      created_on: expect.any(String),
    },
  ]);
});

test("createVersion without deploy creates no deployment", async () => {
  const name = workerName("dep-no-deploy");
  await createWorker(name);
  await createVersion(name, modules(okCode), { deploy: false });
  expect(await deploymentsOf(name)).toEqual([]);
});
