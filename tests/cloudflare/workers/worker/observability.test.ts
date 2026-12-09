import { test, expect, afterAll } from "vitest";
import { CloudflareInvalidInputError } from "../../../../blueprints/cloudflare/transport.ts";
import {
  accountId,
  createWorker,
  expectError,
  failure,
  removeWorkers,
  workerName,
  workers,
} from "../helpers.ts";

afterAll(removeWorkers);

const outOfRange = {
  kind: "invalid input",
  code: "100308",
  status: 400,
  message: "Sampling rate must be inclusively between 0 and 1.",
};

// The settings of logs and traces that differ from the defaults.
const custom = {
  enabled: true,
  head_sampling_rate: 0.5,
  logs: {
    enabled: true,
    head_sampling_rate: 0.25,
    invocation_logs: false,
    persist: false,
  },
  traces: { enabled: true, head_sampling_rate: 0.1, persist: false },
};

test("a head_sampling_rate outside 0 to 1 is refused", async () => {
  expectError(
    await failure(
      createWorker(workerName("obs-rate"), {
        observability: { enabled: true, head_sampling_rate: 1.5 },
      }),
    ),
    CloudflareInvalidInputError,
    outOfRange,
  );
  const name = workerName("obs-rate");
  await createWorker(name);
  for (const observability of [
    { enabled: true, head_sampling_rate: 2 },
    { enabled: true, head_sampling_rate: -1 },
    { enabled: true, logs: { enabled: true, head_sampling_rate: 2 } },
  ]) {
    expectError(
      await failure(
        workers.editWorker({
          account_id: accountId,
          worker_id: name,
          observability,
        }),
      ),
      CloudflareInvalidInputError,
      outOfRange,
    );
  }
});

test("create and PUT take the logs and traces settings, and read them back", async () => {
  const name = workerName("obs");
  const created = await createWorker(name, { observability: custom });
  expect(created.observability).toMatchObject(custom);

  await workers.replaceWorker({ account_id: accountId, worker_id: name, name });
  await workers.replaceWorker({
    account_id: accountId,
    worker_id: name,
    name,
    observability: custom,
  });
  expect(
    (await workers.getWorker({ account_id: accountId, worker_id: name }))
      .observability,
  ).toMatchObject(custom);
});

test("a PATCH ignores the traces settings and logs.persist, and takes the other logs settings", async () => {
  const name = workerName("obs-patch");
  await createWorker(name);
  // A traces head_sampling_rate out of range isn't refused either.
  const patched = await workers.editWorker({
    account_id: accountId,
    worker_id: name,
    observability: {
      ...custom,
      traces: { ...custom.traces, head_sampling_rate: 2 },
    },
  });
  expect(patched.observability).toMatchObject({
    enabled: true,
    head_sampling_rate: 0.5,
    logs: {
      enabled: true,
      head_sampling_rate: 0.25,
      invocation_logs: false,
      persist: true,
    },
    traces: { enabled: false, persist: true },
  });
  expect(patched.observability).not.toMatchObject({
    traces: { head_sampling_rate: 2 },
  });
  expect(
    (await workers.getWorker({ account_id: accountId, worker_id: name }))
      .observability,
  ).toEqual(patched.observability);
});

test("a PATCH that enables observability without logs enables the logs", async () => {
  const name = workerName("obs-enable");
  await createWorker(name);
  const patched = await workers.editWorker({
    account_id: accountId,
    worker_id: name,
    observability: { enabled: true },
  });
  expect(patched.observability).toMatchObject({
    enabled: true,
    logs: { enabled: true },
    traces: { enabled: false },
  });
});
