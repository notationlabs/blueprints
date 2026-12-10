import { test, expect, afterAll } from "vitest";
import { CloudflareInvalidInputError } from "../../../../blueprints/cloudflare/transport.ts";
import {
  accountId,
  createWorker,
  expectError,
  failure,
  removeWorkers,
  workerName,
  workers,
} from "../helpers.ts";

afterAll(removeWorkers);

const noTail = {
  kind: "invalid input",
  code: "10203",
  status: 404,
  message:
    "Tail Worker does not exist on this account. Check the Worker name and try again.",
};

test("a tail consumer must name a Worker that exists", async () => {
  // The tail Worker's name is never created.
  const missing = workerName("tail-missing");
  const name = workerName("tail");
  expectError(
    await failure(createWorker(name, { tail_consumers: [{ name: missing }] })),
    CloudflareInvalidInputError,
    noTail,
  );
  await expect(
    workers.getWorker({ account_id: accountId, worker_id: name }),
  ).rejects.toMatchObject({ status: 404 });

  await createWorker(name);
  expectError(
    await failure(
      workers.editWorker({
        account_id: accountId,
        worker_id: name,
        tail_consumers: [{ name: missing }],
      }),
    ),
    CloudflareInvalidInputError,
    noTail,
  );
  expect(
    (await workers.getWorker({ account_id: accountId, worker_id: name }))
      .tail_consumers,
  ).toEqual([]);
});
