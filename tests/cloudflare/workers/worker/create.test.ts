import { test, expect, beforeAll, afterAll } from "vitest";
import {
  accountId,
  createWorker,
  removeWorkers,
  workerName,
  workers,
} from "../helpers.ts";

// What a Worker created with only a name holds, and whether the reads see it
// at once.

const name = workerName("create");
let created: Awaited<ReturnType<typeof createWorker>>;

beforeAll(async () => {
  created = await createWorker(name);
});

afterAll(removeWorkers);

test("a Worker created with only a name has the default settings", async () => {
  expect(created.id).toMatch(/^[0-9a-f]{32}$/);
  expect(created.name).toBe(name);
  expect(created.subdomain).toEqual({
    enabled: false,
    previews_enabled: false,
    url: expect.stringMatching(
      new RegExp(`^https://${name}\\.[^.]+\\.workers\\.dev$`),
    ),
    preview_url_suffix: expect.stringMatching(
      new RegExp(`^-${name}\\.[^.]+\\.workers\\.dev$`),
    ),
  });
  expect(created.logpush).toBe(false);
  expect(created.observability).toEqual({
    enabled: false,
    head_sampling_rate: 1,
    redact_query_string: false,
    logs: {
      enabled: false,
      head_sampling_rate: 1,
      invocation_logs: true,
      persist: true,
      destinations: [],
    },
    traces: {
      enabled: false,
      head_sampling_rate: 1,
      persist: true,
      destinations: [],
    },
  });
  expect(created.tags).toEqual([]);
  expect(created.tail_consumers).toEqual([]);
  expect(created.deployed_on).toBeNull();
  expect(created.created_on).toBe(created.updated_on);
  expect(created.references).toEqual({
    workers: [],
    domains: [],
    dispatch_namespace_outbounds: [],
    durable_objects: [],
    queues: [],
  });
  expect(created).not.toHaveProperty("previews_base_config");
});

test("getWorker and listWorkers return the Worker as soon as it is created", async () => {
  const fresh = workerName("create-lag");
  const made = await createWorker(fresh);
  const read = await workers.getWorker({
    account_id: accountId,
    worker_id: fresh,
  });
  expect(read).toEqual(made);
  const listed: { id: string }[] = [];
  for (let page = 1; ; page++) {
    const { result } = await workers.listWorkers({
      account_id: accountId,
      page,
      per_page: 100,
    });
    listed.push(...result);
    if (result.length < 100) break;
  }
  expect(listed).toContainEqual(made);
});

test("listWorkers pages with page and per_page, caps per_page at 100, and reads a per_page of 0 as 1", async () => {
  const second = await workers.listWorkers({
    account_id: accountId,
    page: 2,
    per_page: 1,
  });
  expect(second.result).toHaveLength(1);
  expect(second.result_info).toEqual({
    page: 2,
    per_page: 1,
    count: 1,
    total_count: expect.any(Number),
  });

  const big = await workers.listWorkers({
    account_id: accountId,
    per_page: 1000,
  });
  expect(big.result_info).toMatchObject({ page: 1, per_page: 100 });

  const zero = await workers.listWorkers({
    account_id: accountId,
    per_page: 0,
  });
  expect(zero.result_info).toMatchObject({ page: 1, per_page: 1, count: 1 });

  const unpaged = await workers.listWorkers({ account_id: accountId });
  expect(unpaged.result_info).toMatchObject({ page: 1, per_page: 10 });

  const past = await workers.listWorkers({
    account_id: accountId,
    page: 100000,
    per_page: 10,
  });
  expect(past.result).toEqual([]);
  expect(past.result_info).toMatchObject({
    page: 100000,
    per_page: 10,
    count: 0,
  });
});
