import { test, expect, beforeAll, afterAll } from "vitest";
import { CloudflareInvalidInputError } from "../../../../blueprints/cloudflare/transport.ts";
import {
  all,
  createDeployment,
  createVersion,
  createWorker,
  deploymentsOf,
  expectError,
  failure,
  getDeployment,
  modules,
  okCode,
  removeWorkers,
  type Split,
  workerName,
} from "./helpers.ts";

afterAll(removeWorkers);

const name = workerName("dep-splits");
let a: string, b: string, c: string;

beforeAll(async () => {
  await createWorker(name);
  const version = () =>
    createVersion(name, modules(okCode), { deploy: false }).then((v) => v.id);
  a = await version();
  b = await version();
  c = await version();
  await createDeployment(name, all(a));
});

const invalid = (reason: string) => ({
  kind: "invalid input" as const,
  code: "10210",
  status: 400,
  message: `Invalid deployment: Invalid versions - ${reason} - check the request details and try again.`,
});

// Asserts that the deployment is refused for the reason, and that the
// Worker's deployments don't change.
async function refused(versions: Split[], reason: string) {
  const before = await deploymentsOf(name);
  expectError(
    await failure(createDeployment(name, versions)),
    CloudflareInvalidInputError,
    invalid(reason),
  );
  expect(await deploymentsOf(name)).toEqual(before);
}

test("a 50/50 split of two versions is accepted and read back", async () => {
  const versions = [
    { version_id: a, percentage: 50 },
    { version_id: b, percentage: 50 },
  ];
  const { id } = await createDeployment(name, versions);
  expect((await getDeployment(name, id)).versions).toEqual(versions);
});

test("a split of 33.33/66.67 is accepted and read back as sent", async () => {
  const versions = [
    { version_id: a, percentage: 33.33 },
    { version_id: b, percentage: 66.67 },
  ];
  const { id } = await createDeployment(name, versions);
  expect((await getDeployment(name, id)).versions).toEqual(versions);
});

test("a version at 0% is accepted and read back at 0%", async () => {
  const versions = [
    { version_id: a, percentage: 0 },
    { version_id: b, percentage: 100 },
  ];
  const { id } = await createDeployment(name, versions);
  expect((await getDeployment(name, id)).versions).toEqual(versions);
});

test("three versions are refused", async () => {
  await refused(
    [
      { version_id: a, percentage: 30 },
      { version_id: b, percentage: 30 },
      { version_id: c, percentage: 40 },
    ],
    "one or two versions are required.",
  );
});

test("an empty versions list is refused", async () => {
  await refused([], "one or two versions are required.");
});

test("percentages that don't total 100 are refused", async () => {
  const reason = "percentages must sum to 100 (with approximation error 1e-6).";
  await refused(
    [
      { version_id: a, percentage: 50 },
      { version_id: b, percentage: 40 },
    ],
    reason,
  );
  await refused([{ version_id: a, percentage: 90 }], reason);
});

test("a version without a percentage is refused as if the percentages didn't total 100", async () => {
  await refused(
    [{ version_id: a }],
    "percentages must sum to 100 (with approximation error 1e-6).",
  );
});

test("the same version twice is refused", async () => {
  await refused(
    [
      { version_id: a, percentage: 50 },
      { version_id: a, percentage: 50 },
    ],
    "two different versions in a deployment cannot have the same ID.",
  );
});

test("a version without a version_id is refused as if its version_id were empty", async () => {
  const before = await deploymentsOf(name);
  expectError(
    await failure(createDeployment(name, [{ percentage: 100 } as never])),
    CloudflareInvalidInputError,
    {
      kind: "invalid input",
      code: "10210",
      status: 400,
      message:
        'Invalid deployment: The value "" is invalid for field "version_id" - check the request details and try again.',
    },
  );
  expect(await deploymentsOf(name)).toEqual(before);
});

test("listDeployments returns each version's version_id", async () => {
  const listed = await deploymentsOf(name);
  // The deployment of beforeAll and those of the tests that deploy a split.
  expect(listed.length).toBeGreaterThanOrEqual(4);
  for (const deployment of listed) {
    expect(deployment.versions.length).toBeGreaterThan(0);
    for (const version of deployment.versions) {
      expect([a, b]).toContain(version.version_id);
    }
  }
});
