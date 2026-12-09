import { test, expect, afterAll } from "vitest";
import {
  accountId,
  createWorker,
  removeWorkers,
  workerName,
  workers,
} from "../helpers.ts";

// The `worker_id` of the Worker calls is the Worker's id or its name.

afterAll(removeWorkers);

test("getWorker, editWorker and deleteWorker take the Worker's id or its name", async () => {
  const name = workerName("worker-id");
  const { id } = await createWorker(name);

  const byId = await workers.getWorker({
    account_id: accountId,
    worker_id: id,
  });
  const byName = await workers.getWorker({
    account_id: accountId,
    worker_id: name,
  });
  expect(byId).toEqual(byName);
  expect(byId.id).toBe(id);

  await workers.editWorker({
    account_id: accountId,
    worker_id: id,
    tags: ["by-id"],
  });
  expect(
    (await workers.getWorker({ account_id: accountId, worker_id: name })).tags,
  ).toEqual(["by-id"]);
  await workers.editWorker({
    account_id: accountId,
    worker_id: name,
    tags: ["by-name"],
  });
  expect(
    (await workers.getWorker({ account_id: accountId, worker_id: id })).tags,
  ).toEqual(["by-name"]);

  await workers.deleteWorker({ account_id: accountId, worker_id: id });
  await expect(
    workers.getWorker({ account_id: accountId, worker_id: name }),
  ).rejects.toMatchObject({ status: 404 });

  const other = workerName("worker-id-name");
  await createWorker(other);
  await workers.deleteWorker({ account_id: accountId, worker_id: other });
  await expect(
    workers.getWorker({ account_id: accountId, worker_id: other }),
  ).rejects.toMatchObject({ status: 404 });
});
