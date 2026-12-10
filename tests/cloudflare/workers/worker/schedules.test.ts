import { test, expect, beforeAll, afterAll } from "vitest";
import { call } from "../../../../blueprints/cloudflare/transport.ts";
import {
  accountId,
  createVersion,
  createWorker,
  failure,
  modules,
  okCode,
  removeWorkers,
  workerName,
  workers,
} from "../helpers.ts";

// The Cron Triggers of a Worker. The tests run in order.

const name = workerName("schedules");

const updateSchedules = (crons: string[]) =>
  workers.updateSchedules({
    account_id: accountId,
    script_name: name,
    body: crons.map((cron) => ({ cron })),
  });

const crons = async () =>
  (
    await workers.getSchedules({ account_id: accountId, script_name: name })
  ).schedules.map((s) => s.cron);

// The status, code and message of the error that a call fails with.
const refusal = async (promise: Promise<unknown>) => {
  const error = await failure(promise);
  return { status: error.status, code: error.code, message: error.message };
};

beforeAll(async () => {
  await createWorker(name);
});

afterAll(removeWorkers);

test("a new Worker has no schedules, and can't take any before it has a version", async () => {
  expect(
    await workers.getSchedules({ account_id: accountId, script_name: name }),
  ).toEqual({
    schedules: [],
  });
  expect(await refusal(updateSchedules(["*/30 * * * *"]))).toEqual({
    status: 404,
    code: "10007",
    message: "This Worker does not exist on your account.",
  });
  expect(await crons()).toEqual([]);
});

test("getSchedules reads the schedules that updateSchedules sets, which it returns", async () => {
  await createVersion(name, modules(okCode));
  const { schedules } = await updateSchedules(["*/30 * * * *", "0 4 * * 1"]);
  // The schedules come back in no particular order.
  expect(schedules.map((s) => s.cron).sort()).toEqual([
    "*/30 * * * *",
    "0 4 * * 1",
  ]);
  for (const schedule of schedules) {
    expect(schedule).toEqual({
      cron: expect.any(String),
      created_on: expect.any(String),
      modified_on: expect.any(String),
    });
  }
  expect(
    await workers.getSchedules({ account_id: accountId, script_name: name }),
  ).toEqual({ schedules: expect.arrayContaining(schedules) });
});

test("a PUT replaces the schedules, and removes those that it leaves out", async () => {
  await updateSchedules(["*/30 * * * *"]);
  expect(await crons()).toEqual(["*/30 * * * *"]);
});

test("a deployed version and a PUT of the Worker keep the schedules", async () => {
  await createVersion(name, modules(okCode));
  expect(await crons()).toEqual(["*/30 * * * *"]);
  await workers.replaceWorker({ account_id: accountId, worker_id: name, name });
  expect(await crons()).toEqual(["*/30 * * * *"]);
});

test("an invalid cron is refused and the schedules stay", async () => {
  expect(await refusal(updateSchedules(["61 * * * *"]))).toEqual({
    status: 400,
    code: "10100",
    message: "invalid cron string: 61 * * * *",
  });
  expect(await crons()).toEqual(["*/30 * * * *"]);
});

test("updateSchedules refuses a request without the list or a schedule without a cron", async () => {
  // Sent with `call`, because the client's types refuse both requests.
  const put = (body?: unknown) =>
    call("PUT /accounts/{account_id}/workers/scripts/{script_name}/schedules", {
      path: { account_id: accountId, script_name: name },
      body,
    });
  // Without a body, the request has no JSON Content-Type.
  expect(await refusal(put())).toEqual({
    status: 415,
    code: "10001",
    message: "Content-Type must be one of: application/json",
  });
  expect(await refusal(put([{}]))).toEqual({
    status: 400,
    code: "10100",
    message: "invalid cron string: ",
  });
  expect(await crons()).toEqual(["*/30 * * * *"]);
});

test("a PUT of an empty list removes the schedules", async () => {
  await updateSchedules([]);
  expect(await crons()).toEqual([]);
});
