import { test, expect, beforeAll, afterAll } from "vitest";
import { CloudflareInvalidInputError } from "../../../../blueprints/cloudflare/transport.ts";
import {
  accountId,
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
  workerName,
  workers,
} from "./helpers.ts";

afterAll(removeWorkers);

const name = workerName("dep-strategy");
let versionId: string;

beforeAll(async () => {
  await createWorker(name);
  versionId = (await createVersion(name, modules(okCode))).id;
});

test("a deployment without a strategy is accepted, and read back with the strategy percentage", async () => {
  const { id } = await workers.createDeployment({
    account_id: accountId,
    script_name: name,
    versions: all(versionId),
  } as never);
  expect((await getDeployment(name, id)).strategy).toBe("percentage");
});

test("an unknown strategy is refused", async () => {
  const before = await deploymentsOf(name);
  expectError(
    await failure(
      createDeployment(name, all(versionId), { strategy: "bogus" }),
    ),
    CloudflareInvalidInputError,
    {
      kind: "invalid input",
      code: "10210",
      status: 400,
      message: `Invalid deployment: The value "bogus" is invalid for field "strategy" - check the request details and try again.`,
    },
  );
  expect(await deploymentsOf(name)).toEqual(before);
});
