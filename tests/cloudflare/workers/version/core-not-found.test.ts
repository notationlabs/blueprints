import { randomUUID } from "node:crypto";
import { test, expect, beforeAll, afterAll } from "vitest";
import {
  CloudflareInvalidInputError,
  CloudflareNotFoundError,
} from "../../../../blueprints/cloudflare/transport.ts";
import {
  accountId,
  createVersion,
  createWorker,
  expectError,
  failure,
  modules,
  okCode,
  removeWorkers,
  workerName,
  workers,
} from "../helpers.ts";
import { versionIds } from "./core-helpers.ts";

const name = workerName("core-missing");
const empty = workerName("core-empty");
// A name that no Worker has: the test creates no Worker with it.
const missing = workerName("core-never-created");

beforeAll(async () => {
  await createWorker(name);
  await createWorker(empty);
  await createVersion(name, modules(okCode), { deploy: false });
});

afterAll(removeWorkers);

const workerNotFound = {
  kind: "not found",
  code: "10007",
  status: 404,
  message: "This Worker does not exist on your account.",
};
const versionNotFound = {
  kind: "not found",
  code: "10071",
  status: 404,
  message:
    "The requested Worker version could not be found, please check the ID being passed and try again.",
};
const noVersions = {
  kind: "not found",
  code: "10222",
  status: 404,
  message:
    "This Worker has no versions, which means this Worker has no content or versioned settings.",
};
const malformed = {
  kind: "invalid input",
  code: "10004",
  status: 400,
  message:
    "The parameter 'version_id' is malformed. Please check the url you are requesting is valid.",
};

const onVersion = (version_id: string) => ({
  account_id: accountId,
  worker_id: name,
  version_id,
});

test("createVersion on a Worker that doesn't exist is not found", async () => {
  expectError(
    await failure(createVersion(missing, modules(okCode), { deploy: false })),
    CloudflareNotFoundError,
    workerNotFound,
  );
});

test("getVersion on a Worker that doesn't exist says that the Worker doesn't exist", async () => {
  expectError(
    await failure(
      workers.getVersion({
        account_id: accountId,
        worker_id: missing,
        version_id: randomUUID(),
      }),
    ),
    CloudflareNotFoundError,
    workerNotFound,
  );
});

test("getVersion with an unknown version id is not found", async () => {
  expectError(
    await failure(workers.getVersion(onVersion(randomUUID()))),
    CloudflareNotFoundError,
    versionNotFound,
  );
});

test("deleteVersion with an unknown version id is not found, and deletes nothing", async () => {
  const before = await versionIds(name);
  expectError(
    await failure(workers.deleteVersion(onVersion(randomUUID()))),
    CloudflareNotFoundError,
    versionNotFound,
  );
  expect(await versionIds(name)).toEqual(before);
});

test("a version id that isn't a random UUID is malformed, the nil UUID too", async () => {
  for (const id of ["nope", "00000000-0000-0000-0000-000000000000"]) {
    expectError(
      await failure(workers.getVersion(onVersion(id))),
      CloudflareInvalidInputError,
      malformed,
    );
    expectError(
      await failure(workers.deleteVersion(onVersion(id))),
      CloudflareInvalidInputError,
      malformed,
    );
  }
});

test("getLatestVersion on a Worker without versions is not found", async () => {
  expectError(
    await failure(
      workers.getLatestVersion({ account_id: accountId, worker_id: empty }),
    ),
    CloudflareNotFoundError,
    noVersions,
  );
});

test("listVersions on a Worker without versions lists none", async () => {
  expect(
    await workers.listVersions({ account_id: accountId, worker_id: empty }),
  ).toEqual({
    result: [],
    result_info: { page: 1, per_page: 10, count: 0, total_count: 0 },
  });
});

test("patchLatestVersion on a Worker without versions is not found, and creates no version", async () => {
  expectError(
    await failure(
      workers.patchLatestVersion({
        account_id: accountId,
        worker_id: empty,
        ...modules(okCode),
      }),
    ),
    CloudflareNotFoundError,
    noVersions,
  );
  // A version created after the refusal is the Worker's first.
  const next = await createVersion(empty, modules(okCode), { deploy: false });
  expect(next.number).toBe(1);
});
