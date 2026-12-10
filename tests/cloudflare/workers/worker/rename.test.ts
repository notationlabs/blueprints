import { test, expect, beforeAll, afterAll } from "vitest";
import {
  CloudflareAlreadyExistsError,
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

// A PATCH or PUT with a new `name` renames the Worker. The tests run in order.

const before = workerName("rename");
const after = workerName("rename-new");
const other = workerName("rename-other");
let id: string;
let versionIds: string[];

const versions = async (worker: string) =>
  (
    await workers.listVersions({ account_id: accountId, worker_id: worker })
  ).result.map((v) => v.id);

beforeAll(async () => {
  ({ id } = await createWorker(before));
  await createWorker(other);
  await createVersion(before, modules(okCode));
  await workers.updateSchedules({
    account_id: accountId,
    script_name: before,
    body: [{ cron: "*/30 * * * *" }],
  });
  versionIds = await versions(before);
});

// `removeWorkers` deletes by the name that the Worker was created with, so the
// renamed Worker is deleted by its id.
afterAll(async () => {
  await workers
    .deleteWorker({ account_id: accountId, worker_id: id, force: true })
    .catch(() => {});
  await removeWorkers();
});

test("a PATCH with a new name renames the Worker and keeps its id, versions and schedules", async () => {
  const renamed = await workers.editWorker({
    account_id: accountId,
    worker_id: before,
    name: after,
  });
  expect(renamed).toMatchObject({ id, name: after });

  expectError(
    await failure(
      workers.getWorker({ account_id: accountId, worker_id: before }),
    ),
    CloudflareNotFoundError,
    {
      kind: "not found",
      code: "10007",
      status: 404,
      message: "This Worker does not exist on your account.",
    },
  );
  expect(
    (await workers.getWorker({ account_id: accountId, worker_id: id })).name,
  ).toBe(after);
  expect(await versions(after)).toEqual(versionIds);

  const schedules = await workers.getSchedules({
    account_id: accountId,
    script_name: after,
  });
  expect(schedules.schedules).toMatchObject([{ cron: "*/30 * * * *" }]);
  expectError(
    await failure(
      workers.getSchedules({ account_id: accountId, script_name: before }),
    ),
    CloudflareNotFoundError,
    {
      kind: "not found",
      code: "10007",
      status: 404,
      message: "This Worker does not exist on your account.",
    },
  );
});

test("a Worker can't be renamed to the name of another Worker", async () => {
  const taken = {
    kind: "already exists",
    code: "10040",
    status: 409,
    message:
      "A Worker with the name '{name}' already exists. Choose a different name.",
  };
  expectError(
    await failure(
      workers.editWorker({ account_id: accountId, worker_id: id, name: other }),
    ),
    CloudflareAlreadyExistsError,
    taken,
  );
  expectError(
    await failure(
      workers.replaceWorker({
        account_id: accountId,
        worker_id: id,
        name: other,
      }),
    ),
    CloudflareAlreadyExistsError,
    taken,
  );
  expect(
    (await workers.getWorker({ account_id: accountId, worker_id: id })).name,
  ).toBe(after);
});

test("a Worker can't be renamed to an invalid name", async () => {
  expectError(
    await failure(
      workers.editWorker({
        account_id: accountId,
        worker_id: id,
        name: workerName("rename-UPPER"),
      }),
    ),
    CloudflareInvalidInputError,
    {
      kind: "invalid input",
      code: "10016",
      status: 400,
      message:
        "Invalid Worker name. Use only lowercase letters, numbers, underscores and dashes (do not start with a dash).",
    },
  );
});
