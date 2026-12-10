import { test } from "vitest";
import { CloudflareNotFoundError } from "../../../../blueprints/cloudflare/transport.ts";
import {
  accountId,
  expectError,
  failure,
  workerName,
  workers,
} from "../helpers.ts";

// The calls on a Worker that doesn't exist. The name is never created.

const missing = workerName("missing");
const onMissing = { account_id: accountId, worker_id: missing };

const notFound = {
  kind: "not found",
  code: "10007",
  status: 404,
  message: "This Worker does not exist on your account.",
};

test("every call on a Worker that doesn't exist fails with not found", async () => {
  for (const call of [
    () => workers.getWorker(onMissing),
    () =>
      workers.getWorker({
        ...onMissing,
        worker_id: "0123456789abcdef0123456789abcdef",
      }),
    () => workers.editWorker({ ...onMissing, logpush: true }),
    () => workers.replaceWorker({ ...onMissing, name: missing }),
    () => workers.deleteWorker(onMissing),
    () => workers.deleteWorker({ ...onMissing, force: true }),
    () => workers.getSchedules({ account_id: accountId, script_name: missing }),
    () =>
      workers.updateSchedules({
        account_id: accountId,
        script_name: missing,
        body: [{ cron: "*/30 * * * *" }],
      }),
  ]) {
    expectError(await failure(call()), CloudflareNotFoundError, notFound);
  }
});
