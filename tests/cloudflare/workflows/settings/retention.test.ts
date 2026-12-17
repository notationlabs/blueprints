import { expect, test } from "vitest";
import { account, expectError, failure, workflows } from "../helpers.ts";
import {
  call,
  CloudflareError,
} from "../../../../blueprints/cloudflare/transport.ts";
import { expectLeftOut } from "../../../helpers.ts";

test("account settings return millisecond durations and an empty patch preserves both defaults", async () => {
  const before = await workflows.getSettings(account);
  expect(before).toEqual({
    default_retention: {
      success_retention: expect.any(Number),
      error_retention: expect.any(Number),
    },
  });
  for (const duration of Object.values(before.default_retention!)) {
    expect(Number.isSafeInteger(duration)).toBe(true);
    expect(duration).toBeGreaterThan(0);
    expect(duration).toBeLessThanOrEqual(30 * 24 * 60 * 60 * 1000);
  }
  const patch = await workflows.updateSettings(account);
  expect(patch).toEqual(before);
  expectLeftOut({ before, patch }, account);
  expect(await workflows.getSettings(account)).toEqual(before);
});

test("a settings PATCH with no request body fails without changing either account default", async () => {
  const before = await workflows.getSettings(account);
  const request = call("PATCH /accounts/{account_id}/workflows/settings", {
    path: account,
  });
  expectError(await failure(request), CloudflareError, {
    status: 400,
    code: "10002",
    message: "workflows.api.error.body",
  });
  expect(await workflows.getSettings(account)).toEqual(before);
});
