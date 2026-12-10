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
  workerName,
} from "./helpers.ts";

afterAll(removeWorkers);

const name = workerName("dep-code-update");
let version: string;

beforeAll(async () => {
  await createWorker(name);
  version = (await createVersion(name, modules(okCode), { deploy: false })).id;
  await createDeployment(name, all(version));
});

const invalid = (reason: string) => ({
  kind: "invalid input" as const,
  code: "10210",
  status: 400,
  message: `Invalid deployment: invalid code_update_strategy: ${reason} - check the request details and try again.`,
});

// Asserts that the strategy is refused for the reason, and that the Worker's
// deployments don't change.
async function refused(
  code_update_strategy: Record<string, unknown>,
  reason: string,
) {
  const before = await deploymentsOf(name);
  expectError(
    await failure(
      createDeployment(name, all(version), { code_update_strategy }),
    ),
    CloudflareInvalidInputError,
    invalid(reason),
  );
  expect(await deploymentsOf(name)).toEqual(before);
}

test("a deferred code_update_strategy with a max_delay with a fraction, such as 1.5, or of 0 or 86400, is accepted, and the deployment isn't read back with it", async () => {
  for (const max_delay of [1.5, 0, 86400]) {
    const { id } = await createDeployment(name, all(version), {
      code_update_strategy: { mode: "deferred", max_delay },
    });
    expect(await getDeployment(name, id)).not.toHaveProperty(
      "code_update_strategy",
    );
  }
});

test("a max_delay below 0, above 86400, or finer than a millisecond is refused, and makes no deployment", async () => {
  for (const max_delay of [-1, 86401, 0.0001]) {
    await refused(
      { mode: "deferred", max_delay },
      '"code_update_strategy.max_delay" must be between 0 and 86400 seconds and use millisecond precision',
    );
  }
});

test("a max_delay with the mode immediate is refused, and makes no deployment", async () => {
  await refused(
    { mode: "immediate", max_delay: 5 },
    '"code_update_strategy.max_delay" cannot be set when mode is "immediate"',
  );
});

test("a code_update_strategy without mode is refused, with max_delay or without, and makes no deployment", async () => {
  for (const strategy of [{}, { max_delay: 5 }]) {
    await refused(
      strategy,
      'the value "" is invalid for field "code_update_strategy.mode"',
    );
  }
});
