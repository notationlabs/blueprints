import { randomUUID } from "node:crypto";
import { expect, onTestFinished, test } from "vitest";
import { CloudflarePermissionError } from "../../../../blueprints/cloudflare/transport.ts";
import {
  account,
  workflows,
  uniqueName,
  invalid,
  missing,
  expectError,
  failure,
} from "../helpers.ts";
import type { CreateConcurrencyKeyInput } from "../../../../blueprints/cloudflare/workflows.ts";

const disabled = {
  status: 403,
  code: "10800",
  message: "workflows.api.error.user.feature_disabled",
};

async function tryCreate(input: CreateConcurrencyKeyInput) {
  const key = await workflows.createConcurrencyKey(input);
  const at = { ...account, key_id: key.id };
  onTestFinished(async () => {
    await workflows.deleteConcurrencyKey(at);
    await missing(workflows.getConcurrencyKey(at), "10700", "concurrency_key");
  });
  return key;
}

test("key reads and deletion distinguish an unknown UUID from disabled writes", async () => {
  const at = { ...account, key_id: randomUUID() };
  const page = await workflows.listConcurrencyKeys({
    ...account,
    page: 1,
    per_page: 2,
  });
  expect(page.result_info).toMatchObject({
    page: 1,
    per_page: 2,
    count: page.result.length,
    total_count: expect.any(Number),
    total_pages: expect.any(Number),
  });
  expect(page.result.length).toBeLessThanOrEqual(2);
  await missing(workflows.getConcurrencyKey(at), "10700", "concurrency_key");
  await missing(workflows.deleteConcurrencyKey(at), "10700", "concurrency_key");
  expectError(
    await failure(workflows.updateConcurrencyKey({ ...at, limit: 3 })),
    CloudflarePermissionError,
    disabled,
  );
  for (const grouped of [true, false]) {
    expectError(
      await failure(
        tryCreate({ ...account, name: uniqueName(), limit: 1, grouped }),
      ),
      CloudflarePermissionError,
      disabled,
    );
  }
});

test("key validation runs before the feature check for required members and nonpositive limits", async () => {
  const name = uniqueName();
  for (const body of [
    { name },
    { limit: 1 },
    { name: "", limit: 1 },
    { name, limit: -1 },
    { name, limit: 0 },
  ]) {
    await invalid(tryCreate({ ...account, ...body } as never));
  }
  const at = { ...account, key_id: randomUUID() };
  await missing(workflows.getConcurrencyKey(at), "10700", "concurrency_key");
  await invalid(workflows.updateConcurrencyKey(at as never));
  for (const limit of [0, -1])
    await invalid(workflows.updateConcurrencyKey({ ...at, limit }));
  const malformed = { ...account, key_id: "invalid" };
  await invalid(workflows.getConcurrencyKey(malformed));
  await invalid(workflows.updateConcurrencyKey({ ...malformed, limit: 1 }));
  await invalid(workflows.deleteConcurrencyKey(malformed));
  await invalid(workflows.listConcurrencyKeys({ ...account, per_page: 101 }));
});
