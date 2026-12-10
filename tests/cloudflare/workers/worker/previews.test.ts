import { test, expect, afterAll } from "vitest";
import {
  accountId,
  createWorker,
  removeWorkers,
  workerName,
  workers,
} from "../helpers.ts";

afterAll(removeWorkers);

test("subdomain.previews_enabled is set on create and by a PATCH, apart from subdomain.enabled", async () => {
  const name = workerName("previews");
  const created = await createWorker(name, {
    subdomain: { previews_enabled: true },
  });
  expect(created.subdomain).toMatchObject({
    enabled: false,
    previews_enabled: true,
  });

  await workers.editWorker({
    account_id: accountId,
    worker_id: name,
    subdomain: { enabled: true, previews_enabled: false },
  });
  expect(
    (await workers.getWorker({ account_id: accountId, worker_id: name }))
      .subdomain,
  ).toMatchObject({ enabled: true, previews_enabled: false });
});

test("a PATCH of subdomain.enabled alone keeps subdomain.previews_enabled", async () => {
  const name = workerName("previews-kept");
  await createWorker(name, { subdomain: { previews_enabled: true } });
  for (const enabled of [true, false]) {
    await workers.editWorker({
      account_id: accountId,
      worker_id: name,
      subdomain: { enabled },
    });
    expect(
      (await workers.getWorker({ account_id: accountId, worker_id: name }))
        .subdomain,
    ).toMatchObject({ enabled, previews_enabled: true });
  }
});
