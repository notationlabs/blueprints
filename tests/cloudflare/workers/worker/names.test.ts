import { test, expect, afterAll } from "vitest";
import {
  CloudflareAlreadyExistsError,
  CloudflareInvalidInputError,
} from "../../../../blueprints/cloudflare/transport.ts";
import {
  accountId,
  createWorker,
  expectError,
  failure,
  removeWorkers,
  workerName,
  workers,
} from "../helpers.ts";

// Which names createWorker takes. Names that it might accept and that
// `createWorker` from the helpers wouldn't delete are created with `make`,
// which deletes them by id after the tests.

const made: string[] = [];
const make = async (name: string) => {
  const worker = await workers.createWorker({ account_id: accountId, name });
  made.push(worker.id);
  return worker;
};

afterAll(async () => {
  for (const id of made) {
    await workers.deleteWorker({
      account_id: accountId,
      worker_id: id,
      force: true,
    });
  }
  await removeWorkers();
});

const invalidName = {
  kind: "invalid input",
  code: "10016",
  status: 400,
  message:
    "Invalid Worker name. Use only lowercase letters, numbers, underscores and dashes (do not start with a dash).",
};

test("a Worker can't be created with the name of another Worker, which stays as it was", async () => {
  const name = workerName("names-taken");
  const first = await createWorker(name, { tags: ["first"] });
  expectError(
    await failure(createWorker(name, { tags: ["second"] })),
    CloudflareAlreadyExistsError,
    {
      kind: "already exists",
      code: "10040",
      status: 409,
      message:
        "A Worker with the name '{name}' already exists. Choose a different name.",
    },
  );
  expect(
    await workers.getWorker({ account_id: accountId, worker_id: name }),
  ).toEqual(first);
});

test("a Worker can't be created without a name, or with an empty name", async () => {
  expectError(
    await failure(workers.createWorker({ account_id: accountId } as never)),
    CloudflareInvalidInputError,
    invalidName,
  );
  expectError(
    await failure(workers.createWorker({ account_id: accountId, name: "" })),
    CloudflareInvalidInputError,
    invalidName,
  );
});

test("a name with an upper-case letter, a dot, a space or a leading dash is refused", async () => {
  for (const name of [
    workerName("names-UPPER"),
    workerName("names.dot"),
    workerName("names space"),
    `-${workerName("names-lead")}`,
  ]) {
    expectError(
      await failure(workers.createWorker({ account_id: accountId, name })),
      CloudflareInvalidInputError,
      invalidName,
    );
  }
});

test("a name may have an underscore or a trailing dash", async () => {
  const underscore = workerName("names_under");
  const trailing = `${workerName("names-trail")}-`;
  expect((await make(underscore)).name).toBe(underscore);
  expect((await make(trailing)).name).toBe(trailing);
});

test("a name may be 256 characters long, and no longer", async () => {
  const prefix = workerName("names-long");
  const longest = prefix + "a".repeat(256 - prefix.length);
  expect((await make(longest)).name).toBe(longest);
  expectError(
    await failure(
      workers.createWorker({ account_id: accountId, name: `${longest}a` }),
    ),
    CloudflareInvalidInputError,
    invalidName,
  );
});

test("a worker_id with an upper-case letter is refused as a missing path parameter", async () => {
  expectError(
    await failure(
      workers.getWorker({
        account_id: accountId,
        worker_id: workerName("names-UPPER"),
      }),
    ),
    CloudflareInvalidInputError,
    {
      kind: "invalid input",
      code: "10003",
      status: 400,
      message:
        "Missing required url parameter '{parameter}', please check the url you are requesting is valid.",
    },
  );
});
