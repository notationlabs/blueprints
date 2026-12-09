import { test, expect, afterAll } from "vitest";
import {
  CloudflareNotFoundError,
  CloudflarePreconditionError,
} from "../../../../blueprints/cloudflare/transport.ts";
import {
  accountId,
  createVersion,
  createWorker,
  deploy,
  expectError,
  failure,
  getVersion,
  modules,
  okCode,
  removeWorkers,
  workerName,
  workers,
} from "../helpers.ts";
import { deployments, eventually, versionIds } from "./core-helpers.ts";

afterAll(removeWorkers);

const remove = (worker: string, version_id: string) =>
  workers.deleteVersion({
    account_id: accountId,
    worker_id: worker,
    version_id,
  });

const activelyDeployed = {
  kind: "refused",
  code: "10339",
  status: 409,
  message: "Actively deployed versions cannot be deleted.",
};

const versionNotFound = {
  kind: "not found",
  code: "10071",
  status: 404,
  message:
    "The requested Worker version could not be found, please check the ID being passed and try again.",
};

test("a version that no deployment uses and isn't the newest is deleted, and is then not found", async () => {
  const name = workerName("core-delete");
  await createWorker(name);
  const deployed = await createVersion(name, modules(okCode));
  const version = await createVersion(name, modules(okCode), { deploy: false });
  const newest = await createVersion(name, modules(okCode), { deploy: false });
  await eventually(() => getVersion(name, newest.id));
  await remove(name, version.id);
  await eventually(async () =>
    expectError(
      await failure(getVersion(name, version.id)),
      CloudflareNotFoundError,
      versionNotFound,
    ),
  );
  expect(
    await eventually(async () => {
      const ids = await versionIds(name);
      expect(ids).not.toContain(version.id);
      return ids;
    }),
  ).toEqual([newest.id, deployed.id]);
});

test("the newest version can't be deleted, even when no deployment uses it", async () => {
  const name = workerName("core-delete-newest");
  await createWorker(name);
  await createVersion(name, modules(okCode));
  const newest = await createVersion(name, modules(okCode), { deploy: false });
  await eventually(() => getVersion(name, newest.id));
  expectError(
    await failure(remove(name, newest.id)),
    CloudflarePreconditionError,
    {
      kind: "refused",
      code: "10339",
      status: 409,
      message: "The latest version cannot be deleted.",
    },
  );
  expect((await getVersion(name, newest.id)).id).toBe(newest.id);
});

test("the version that the latest deployment serves can't be deleted, and stays", async () => {
  const name = workerName("core-delete-live");
  await createWorker(name);
  const version = await createVersion(name, modules(okCode));
  await eventually(() => getVersion(name, version.id));
  expectError(
    await failure(remove(name, version.id)),
    CloudflarePreconditionError,
    activelyDeployed,
  );
  expect((await getVersion(name, version.id)).id).toBe(version.id);
});

test("a version that the latest deployment splits traffic to can't be deleted", async () => {
  const name = workerName("core-delete-split");
  await createWorker(name);
  const a = await createVersion(name, modules(okCode));
  const b = await createVersion(name, modules(okCode), { deploy: false });
  await workers.createDeployment({
    account_id: accountId,
    script_name: name,
    strategy: "percentage",
    versions: [
      { version_id: a.id, percentage: 50 },
      { version_id: b.id, percentage: 50 },
    ],
  } as never);
  for (const version of [a, b]) {
    expectError(
      await failure(remove(name, version.id)),
      CloudflarePreconditionError,
      activelyDeployed,
    );
  }
});

test("a version that only an older deployment serves is deleted, and the older deployment still names it", async () => {
  const name = workerName("core-delete-old");
  await createWorker(name);
  const old = await createVersion(name, modules(okCode));
  const current = await createVersion(name, modules(okCode), { deploy: false });
  await deploy(name, current.id);
  await eventually(async () => expect(await deployments(name)).toHaveLength(2));
  await remove(name, old.id);
  await eventually(async () =>
    expectError(
      await failure(getVersion(name, old.id)),
      CloudflareNotFoundError,
      versionNotFound,
    ),
  );
  const [latest, older] = await deployments(name);
  expect(latest!.versions).toEqual([
    { version_id: current.id, percentage: 100 },
  ]);
  expect(older!.versions).toEqual([{ version_id: old.id, percentage: 100 }]);
});
