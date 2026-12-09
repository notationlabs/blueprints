import { test, expect, afterAll } from "vitest";
import {
  accountId,
  createVersion,
  createWorker,
  modules,
  okCode,
  removeWorkers,
  workerName,
  workers,
} from "../helpers.ts";

afterAll(removeWorkers);

test("a deployed version sets deployed_on and leaves updated_on, which a PATCH changes", async () => {
  const name = workerName("timestamps");
  const created = await createWorker(name);
  const read = () =>
    workers.getWorker({ account_id: accountId, worker_id: name });

  const undeployed = await createVersion(name, modules(okCode), {
    deploy: false,
  });
  expect(undeployed.id).toBeTruthy();
  expect((await read()).deployed_on).toBeNull();

  await createVersion(name, modules(okCode));
  const deployed = await read();
  expect(deployed.deployed_on).not.toBeNull();
  expect(Date.parse(deployed.deployed_on)).toBeGreaterThan(
    Date.parse(created.created_on),
  );
  expect(deployed.updated_on).toBe(created.updated_on);

  await workers.editWorker({
    account_id: accountId,
    worker_id: name,
    logpush: true,
  });
  const patched = await read();
  expect(Date.parse(patched.updated_on)).toBeGreaterThan(
    Date.parse(created.updated_on),
  );
  expect(patched.created_on).toBe(created.created_on);
  expect(patched.deployed_on).toBe(deployed.deployed_on);
});
