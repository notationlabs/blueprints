import { test, expect, beforeAll, afterAll } from "vitest";
import {
  CloudflareError,
  CloudflareInvalidInputError,
} from "../../../../blueprints/cloudflare/transport.ts";
import {
  all,
  createDeployment,
  createVersion,
  createWorker,
  deploymentsOf,
  expectError,
  failure,
  modules,
  okCode,
  removeWorkers,
  unknownId,
  workerName,
} from "./helpers.ts";

// A Worker that has a deployment answers "Version not found" for a version
// that it doesn't have. A Worker without deployments answers with a 500.

afterAll(removeWorkers);

const name = workerName("dep-refs");

beforeAll(async () => {
  await createWorker(name);
  await createVersion(name, modules(okCode));
});

test("a version of another Worker is refused as not found, and no deployment is made", async () => {
  const before = await deploymentsOf(name);
  const other = workerName("dep-refs-other");
  await createWorker(other);
  const version = await createVersion(other, modules(okCode), {
    deploy: false,
  });
  expectError(
    await failure(createDeployment(name, all(version.id))),
    CloudflareInvalidInputError,
    {
      kind: "invalid input",
      code: "10210",
      status: 400,
      message: `Invalid deployment: Version not found: ${version.id} - check the request details and try again.`,
    },
  );
  expect(await deploymentsOf(name)).toEqual(before);
});

test("an unknown version id is refused as not found", async () => {
  const id = unknownId();
  expectError(
    await failure(createDeployment(name, all(id))),
    CloudflareInvalidInputError,
    {
      kind: "invalid input",
      code: "10210",
      status: 400,
      message: `Invalid deployment: Version not found: ${id} - check the request details and try again.`,
    },
  );
});

test("a version id that isn't a UUID is refused", async () => {
  expectError(
    await failure(createDeployment(name, all("nope"))),
    CloudflareInvalidInputError,
    {
      kind: "invalid input",
      code: "10210",
      status: 400,
      message: `Invalid deployment: The value "nope" is invalid for field "version_id" - check the request details and try again.`,
    },
  );
});

test("on a Worker without deployments, an unknown version id gets a 500, and no deployment is made", async () => {
  const fresh = workerName("dep-refs-fresh");
  await createWorker(fresh);
  expectError(
    await failure(createDeployment(fresh, all(unknownId()))),
    CloudflareError,
    {
      kind: "unknown",
      code: "10013",
      status: 500,
      message:
        "An unknown error has occurred. If this error persists, please file a report in workers-sdk (https://github.com/cloudflare/workers-sdk/issues) or reach out to your account team.",
    },
  );
  expect(await deploymentsOf(fresh)).toEqual([]);
});
