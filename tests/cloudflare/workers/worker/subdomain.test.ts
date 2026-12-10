import { test, expect, afterAll } from "vitest";
import {
  accountId,
  createWorker,
  removeWorkers,
  workerName,
  workers,
} from "../helpers.ts";

afterAll(removeWorkers);

test("subdomain.url is the Worker's name under the account's workers.dev subdomain", async () => {
  const { subdomain } = await workers.getAccountSubdomain({
    account_id: accountId,
  });
  expect(subdomain).toMatch(/^[a-z0-9-]+$/);
  const name = workerName("subdomain");
  const created = await createWorker(name);
  expect(created.subdomain.url).toBe(
    `https://${name}.${subdomain}.workers.dev`,
  );
  expect(created.subdomain.preview_url_suffix).toBe(
    `-${name}.${subdomain}.workers.dev`,
  );
});
