import { test, expect, beforeAll, afterAll } from "vitest";
import { call } from "../../../../blueprints/cloudflare/transport.ts";
import {
  accountId,
  createVersion,
  createWorker,
  modules,
  removeWorkers,
  workerName,
  workers,
} from "../helpers.ts";

// The Worker of the Workers API holds the settings that the legacy API kept
// on the script: the workers.dev subdomain, logpush, observability and tail
// consumers. A version doesn't carry them. The tests run in order.

const name = workerName("settings");
const tail = workerName("settings-tail");
const onWorker = { account_id: accountId, worker_id: name };

const read = () => workers.getWorker(onWorker);

// No blueprint has the legacy subdomain call, so it is made with `call`.
const legacySubdomain = async () =>
  (
    await call<{ result: { enabled: boolean } }>(
      "GET /accounts/{account_id}/workers/scripts/{script_name}/subdomain",
      { path: { account_id: accountId, script_name: name } },
    )
  ).result;

beforeAll(async () => {
  await createWorker(tail);
  await createVersion(tail, {
    ...modules(`export default { tail() {} }`),
  });
  await createWorker(name, {
    subdomain: { enabled: true },
    logpush: true,
    observability: { enabled: true, head_sampling_rate: 0.5 },
    tail_consumers: [{ name: tail }],
  });
});

afterAll(removeWorkers);

test("a Worker is created with its settings, which the legacy subdomain call reads", async () => {
  const worker = await read();
  expect(worker.subdomain).toMatchObject({ enabled: true });
  expect(worker.logpush).toBe(true);
  expect(worker.observability).toMatchObject({
    enabled: true,
    head_sampling_rate: 0.5,
  });
  expect(worker.tail_consumers).toMatchObject([{ name: tail }]);
  expect(await legacySubdomain()).toMatchObject({ enabled: true });
});

test("a deployed version leaves the Worker's settings as they were", async () => {
  await createVersion(name, {
    ...modules(`export default { fetch() { return new Response("ok") } }`),
  });
  const worker = await read();
  expect(worker.subdomain).toMatchObject({ enabled: true });
  expect(worker.logpush).toBe(true);
  expect(worker.observability).toMatchObject({ enabled: true });
  expect(worker.tail_consumers).toMatchObject([{ name: tail }]);
});

test("a PATCH that sets only the subdomain changes no other setting", async () => {
  await workers.editWorker({ ...onWorker, subdomain: { enabled: false } });
  const worker = await read();
  expect(worker.subdomain).toMatchObject({ enabled: false });
  expect(worker.logpush).toBe(true);
  expect(worker.tail_consumers).toMatchObject([{ name: tail }]);
  expect(await legacySubdomain()).toMatchObject({ enabled: false });
});

test("a PUT resets each setting that it leaves out", async () => {
  await workers.editWorker({ ...onWorker, subdomain: { enabled: true } });
  await workers.replaceWorker({ ...onWorker, name });
  const worker = await read();
  expect({
    subdomain: worker.subdomain!.enabled,
    logpush: worker.logpush,
    observability: worker.observability!.enabled,
    tail_consumers: worker.tail_consumers,
  }).toEqual({
    subdomain: false,
    logpush: false,
    observability: false,
    tail_consumers: [],
  });
});
