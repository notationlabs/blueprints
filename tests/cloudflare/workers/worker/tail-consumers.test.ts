import { test, expect, afterAll } from "vitest";
import {
  CloudflareInvalidInputError,
  CloudflareNotFoundError,
  CloudflarePreconditionError,
} from "../../../../blueprints/cloudflare/transport.ts";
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

test("a tail consumer is named with name, and a read returns it as name and service", async () => {
  const consumer = workerName("tail-shape-consumer");
  await createWorker(consumer);
  const name = workerName("tail-shape");
  // The `service` beside `name` names a Worker that doesn't exist, and is
  // ignored.
  const created = await createWorker(name, {
    tail_consumers: [
      { name: consumer, service: workerName("tail-shape-other") },
    ],
  } as never);
  const expected = [{ name: consumer, service: consumer }];
  expect(created.tail_consumers).toEqual(expected);
  expect(
    (await workers.getWorker({ account_id: accountId, worker_id: name }))
      .tail_consumers,
  ).toEqual(expected);
});

test("a tail consumer without name is refused, also when it has service", async () => {
  const consumer = workerName("tail-noname-consumer");
  await createWorker(consumer);
  const noName = {
    kind: "invalid input",
    code: "10004",
    status: 400,
    message:
      "The parameter 'script/service' is invalid: must specify either 'script' or 'service'",
  };
  const entries = [{ service: consumer }];
  const name = workerName("tail-noname");
  expectError(
    await failure(createWorker(name, { tail_consumers: entries } as never)),
    CloudflareInvalidInputError,
    noName,
  );
  await createWorker(name);
  expectError(
    await failure(
      workers.editWorker({
        account_id: accountId,
        worker_id: name,
        tail_consumers: entries,
      } as never),
    ),
    CloudflareInvalidInputError,
    noName,
  );
  expectError(
    await failure(
      workers.replaceWorker({
        account_id: accountId,
        worker_id: name,
        name,
        tail_consumers: entries,
      } as never),
    ),
    CloudflareInvalidInputError,
    noName,
  );
  expect(
    (await workers.getWorker({ account_id: accountId, worker_id: name }))
      .tail_consumers,
  ).toEqual([]);
});

test("listTailProducers lists the Workers that tail to the Worker", async () => {
  const consumer = workerName("tail-list-consumer");
  await createWorker(consumer);
  const list = (scriptName: string) =>
    workers.listTailProducers({
      account_id: accountId,
      script_name: scriptName,
    });
  expect(await list(consumer)).toEqual([]);

  const producer = workerName("tail-list-producer");
  await createWorker(producer, { tail_consumers: [{ name: consumer }] });
  expect(await list(consumer)).toEqual([
    expect.objectContaining({
      producer: { script: producer },
      consumer: { script: consumer },
    }),
  ]);

  // The name is never created.
  expectError(
    await failure(list(workerName("tail-list-missing"))),
    CloudflareNotFoundError,
    {
      kind: "not found",
      code: "10108",
      status: 404,
      message: "The trace you are trying to access does not exist.",
    },
  );
});

test("a Worker that other Workers tail to can be deleted only with force, which removes it from their tail_consumers", async () => {
  const consumer = workerName("tail-delete-consumer");
  await createWorker(consumer);
  const producer = workerName("tail-delete-producer");
  await createWorker(producer, { tail_consumers: [{ name: consumer }] });

  expectError(
    await failure(
      workers.deleteWorker({ account_id: accountId, worker_id: consumer }),
    ),
    CloudflarePreconditionError,
    {
      kind: "refused",
      code: "100109",
      status: 422,
      message:
        "Cannot delete this Worker as it is a Tail Worker consumer for other Workers.",
    },
  );
  expect(
    (await workers.getWorker({ account_id: accountId, worker_id: consumer }))
      .name,
  ).toBe(consumer);

  await workers.deleteWorker({
    account_id: accountId,
    worker_id: consumer,
    force: true,
  });
  expect(
    (await workers.getWorker({ account_id: accountId, worker_id: producer }))
      .tail_consumers,
  ).toEqual([]);
});
