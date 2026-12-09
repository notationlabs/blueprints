import { test, expect, beforeAll, afterAll } from "vitest";
import {
  CloudflareInvalidInputError,
  CloudflareNotFoundError,
} from "../../../../blueprints/cloudflare/transport.ts";
import {
  accountId,
  all,
  createDeployment,
  createVersion,
  createWorker,
  deleteDeployment,
  deploymentsOf,
  expectError,
  failure,
  getDeployment,
  modules,
  okCode,
  removeWorkers,
  unknownId,
  workerName,
  workers,
} from "./helpers.ts";

afterAll(removeWorkers);

const name = workerName("dep-missing");
let versionId: string;

beforeAll(async () => {
  await createWorker(name);
  versionId = (await createVersion(name, modules(okCode))).id;
});

const noWorker = {
  kind: "not found" as const,
  code: "10007",
  status: 404,
  message: "This Worker does not exist on your account.",
};

const noDeployment = {
  kind: "not found" as const,
  code: "10336",
  status: 404,
  message: "This deployment does not exist on your Worker.",
};

test("every deployment call on a Worker that doesn't exist is refused as not found", async () => {
  // A name that no Worker has: the test never creates it.
  const ghost = workerName("dep-ghost");
  const [deployment] = await deploymentsOf(name);
  for (const send of [
    () => createDeployment(ghost, all(versionId)),
    () =>
      workers.listDeployments({ account_id: accountId, script_name: ghost }),
    () => getDeployment(ghost, deployment!.id),
    () => deleteDeployment(ghost, deployment!.id),
  ]) {
    expectError(await failure(send()), CloudflareNotFoundError, noWorker);
  }
});

test("getDeployment and deleteDeployment of an unknown deployment id are refused as not found", async () => {
  const id = unknownId();
  expectError(
    await failure(getDeployment(name, id)),
    CloudflareNotFoundError,
    noDeployment,
  );
  expectError(
    await failure(deleteDeployment(name, id)),
    CloudflareNotFoundError,
    noDeployment,
  );
});

test("getDeployment of another Worker's deployment is refused as not found", async () => {
  const other = workerName("dep-missing-other");
  await createWorker(other);
  const version = await createVersion(other, modules(okCode), {
    deploy: false,
  });
  const { id } = await createDeployment(other, all(version.id));
  expectError(
    await failure(getDeployment(name, id)),
    CloudflareNotFoundError,
    noDeployment,
  );
});

test("a deployment id that isn't a UUID, or is the nil UUID, is refused as a malformed parameter", async () => {
  const malformed = {
    kind: "invalid input" as const,
    code: "10004",
    status: 400,
    message:
      "There is a malformed parameter in the request. Please check the url you are requesting is valid.",
  };
  for (const id of ["nope", "00000000-0000-0000-0000-000000000000"]) {
    expectError(
      await failure(getDeployment(name, id)),
      CloudflareInvalidInputError,
      malformed,
    );
    expectError(
      await failure(deleteDeployment(name, id)),
      CloudflareInvalidInputError,
      malformed,
    );
  }
});

test("after a Worker is deleted, its deployments are not found", async () => {
  const doomed = workerName("dep-doomed");
  await createWorker(doomed);
  await createVersion(doomed, modules(okCode));
  const [deployment] = await deploymentsOf(doomed);
  await workers.deleteWorker({ account_id: accountId, worker_id: doomed });
  expectError(
    await failure(
      workers.listDeployments({ account_id: accountId, script_name: doomed }),
    ),
    CloudflareNotFoundError,
    noWorker,
  );
  expectError(
    await failure(getDeployment(doomed, deployment!.id)),
    CloudflareNotFoundError,
    noWorker,
  );
});
