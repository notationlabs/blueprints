import { expect, test } from "vitest";
import {
  CloudflareError,
  CloudflareNotFoundError,
} from "../../../../blueprints/cloudflare/transport.ts";
import { matchError } from "@notation/blueprints-core";
import {
  accountId,
  containers,
  expectError,
  failure,
  malformedId,
  missingId,
} from "./helpers.ts";

const notFound = { kind: "not found", code: "1609", status: 404 } as const;

test("GET, PATCH and DELETE of an application that doesn't exist are refused with 404 1609, also for an id that isn't a UUID", async () => {
  for (const id of [missingId, malformedId]) {
    const input = { account_id: accountId, application_id: id };
    const get = await failure(containers.getApplication(input));
    expectError(get, CloudflareNotFoundError, notFound);
    expect(get.message).toBe(`Container application not found: ${id}`);
    const patch = await failure(
      containers.modifyApplication({ ...input, max_instances: 0 }),
    );
    expectError(patch, CloudflareNotFoundError, notFound);
    expect(patch.message).toBe('{"error":"APPLICATION_NOT_FOUND"}');
    const del = await failure(containers.deleteApplication(input));
    expectError(del, CloudflareNotFoundError, notFound);
    expect(del.message).toBe('{"error":"APPLICATION_NOT_FOUND"}');
  }
});

test("a rollout of an application that doesn't exist is refused with 404 1000", async () => {
  const error = await failure(
    containers.createApplicationRollout({
      account_id: accountId,
      application_id: missingId,
      description: "bp",
      strategy: "rolling",
      step_percentage: 100,
      target_configuration: { command: ["x"] },
    }),
  );
  expectError(error, CloudflareNotFoundError, {
    kind: "not found",
    code: "1000",
    status: 404,
    message:
      '{"success":false,"result":null,"messages":[],"errors":[{"code":1000,"message":"{\\"error\\":\\"application does not exist\\"}"}]}',
  });
  expect(
    matchError(error as CloudflareError, containers.createApplicationRollout),
  ).toBeDefined();
});
