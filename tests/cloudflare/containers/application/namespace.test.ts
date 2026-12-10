import { setTimeout as sleep } from "node:timers/promises";
import { afterAll, beforeAll, expect, test } from "vitest";
import {
  CloudflareAlreadyExistsError,
  CloudflareInvalidInputError,
  CloudflarePreconditionError,
} from "../../../../blueprints/cloudflare/transport.ts";
import {
  code,
  createVersion,
  createWorker,
  doBinding,
  live,
  modules,
  settledNamespaces,
  workerName,
  workers,
} from "../../workers/helpers.ts";
import {
  accountId,
  containers,
  createApplication,
  deleteTestImage,
  expectError,
  getApplication,
  hostedNamespace,
  pushTestImage,
  recordCreated,
  refusedCreate,
  removeCreated,
  removeWorkers,
  settle,
  type TestImage,
} from "./helpers.ts";
import { applicationName } from "../helpers.ts";

let image: TestImage;

beforeAll(async () => {
  image = await pushTestImage("namespace");
});
afterAll(removeCreated);
afterAll(removeWorkers);
afterAll(async () => {
  if (image) await deleteTestImage(image);
});

const on = (namespaceId: string) => ({
  account_id: accountId,
  name: applicationName("namespace"),
  scheduling_policy: "default",
  instances: 0,
  max_instances: 0,
  durable_objects: { namespace_id: namespaceId },
  configuration: { image: image.image },
});

test("a POST on a namespace that isn't container-enabled is refused with 400 1607, and the same POST succeeds once a deployed version lists the class in containers", async () => {
  const { worker, namespaceId } = await hostedNamespace("plain", {
    containers: false,
  });
  const found = await settledNamespaces([worker], (f) =>
    expect(f[`${worker}:K`]).toBeDefined(),
  );
  expect(found[`${worker}:K`]!.use_containers).toBeUndefined();

  // A namespace that was just created can be refused with 1606 for a
  // moment, so the POST is sent again until it gets another answer.
  let error;
  for (let i = 0; ; i++) {
    error = await refusedCreate(on(namespaceId));
    if (error.code !== "1606" || i === 18) break;
    await sleep(5000);
  }
  expectError(error, CloudflarePreconditionError, {
    kind: "refused",
    code: "1607",
    status: 400,
    message: '{"error":"DURABLE_OBJECT_NOT_CONTAINER_ENABLED"}',
  });

  await createVersion(worker, {
    ...modules(code("K")),
    exports: { K: live },
    containers: [{ class_name: "K" }],
    bindings: [doBinding("K")],
  });
  await settledNamespaces([worker], (f) =>
    expect(f[`${worker}:K`]?.use_containers).toBe(true),
  );
  const made = await createApplication("namespace", image.image, {
    durable_objects: { namespace_id: namespaceId },
  });
  expect(made.durable_objects).toEqual({ namespace_id: namespaceId });
});

test("a POST on a namespace that doesn't exist is refused with 400 1606", async () => {
  const error = await refusedCreate(on("0".repeat(32)));
  expectError(error, CloudflareInvalidInputError, {
    kind: "invalid input",
    code: "1606",
    status: 400,
    message: '{"error":"DURABLE_OBJECT_NOT_FOUND"}',
  });
});

const notFound = {
  kind: "invalid input",
  code: "1606",
  status: 400,
  message: '{"error":"DURABLE_OBJECT_NOT_FOUND"}',
} as const;

test("a POST is refused with 400 1606 for a Worker or class that doesn't exist and for the namespace of a deleted Worker", async () => {
  const { worker } = await hostedNamespace("no-class");
  const gone = await hostedNamespace("gone");
  await workers.deleteWorker({
    account_id: accountId,
    worker_id: gone.worker,
    force: true,
  });
  for (const durable_objects of [
    { script_name: "bp-none-00000000", class_name: "K" },
    { script_name: worker, class_name: "Nope" },
    { namespace_id: gone.namespaceId },
    { script_name: gone.worker, class_name: "K" },
  ]) {
    const error = await refusedCreate({ ...on(""), durable_objects });
    expectError(error, CloudflareInvalidInputError, notFound);
  }
});

test("a POST on a namespace that no version has made yet is refused with 400 1606, and the same POST succeeds within 60 seconds of the version that makes it returning, any refusal before then being 1606", async () => {
  const worker = workerName("later");
  await createWorker(worker);
  const durable_objects = { script_name: worker, class_name: "K" };
  const error = await refusedCreate({ ...on(""), durable_objects });
  expectError(error, CloudflareInvalidInputError, notFound);

  await createVersion(worker, {
    ...modules(code("K")),
    exports: { K: live },
    containers: [{ class_name: "K" }],
    bindings: [doBinding("K")],
  });
  // The tests' earlier runs saw 1606 for a few seconds after the version, so
  // the POST is sent again on 1606, and the refusals are counted.
  const started = Date.now();
  let refusals = 0;
  for (;;) {
    const attempt = await settle(
      containers.createApplication({ ...on(""), durable_objects } as never),
    );
    if (attempt.ok) {
      recordCreated(attempt.body.id);
      break;
    }
    expectError(attempt.error, CloudflareInvalidInputError, notFound);
    refusals++;
    expect(Date.now() - started).toBeLessThan(60_000);
    await sleep(2000);
  }
  console.log(JSON.stringify({ refusals, ms: Date.now() - started }));
});

test("a POST with a namespace_id that isn't hexadecimal is refused with 500 1000", async () => {
  for (const namespace_id of ["nope", "z".repeat(32)]) {
    const error = await refusedCreate(on(namespace_id));
    expectError(error, CloudflareInvalidInputError, {
      kind: "invalid input",
      code: "1000",
      status: 500,
      message:
        '{"error":"there has been an error checking the application durable object"}',
    });
  }
});

test("a POST on a namespace that has an application is refused with 400 1608, and the namespace takes a new application at once after the delete", async () => {
  const { namespaceId } = await hostedNamespace("taken");
  const first = await createApplication("taken", image.image, {
    durable_objects: { namespace_id: namespaceId },
  });
  const error = await refusedCreate(on(namespaceId));
  expectError(error, CloudflareAlreadyExistsError, {
    kind: "already exists",
    code: "1608",
    status: 400,
    message:
      '{"error":"DURABLE_OBJECT_ALREADY_HAS_APPLICATION","details":{details}}',
  });
  expect(error.message).toContain(
    `"details":{"name":"${first.name}","id":"${first.id}"}`,
  );

  await containers.deleteApplication({
    account_id: accountId,
    application_id: first.id,
  });
  const second = await createApplication("taken", image.image, {
    durable_objects: { namespace_id: namespaceId },
  });
  expect(second.durable_objects).toEqual({ namespace_id: namespaceId });
});

test("an application stays, with its namespace id, after the Worker that hosts the namespace is deleted", async () => {
  const { worker, namespaceId } = await hostedNamespace("worker-gone");
  const made = await createApplication("worker-gone", image.image, {
    durable_objects: { namespace_id: namespaceId },
  });
  await workers.deleteWorker({
    account_id: accountId,
    worker_id: worker,
    force: true,
  });
  await sleep(10_000);
  const read = await getApplication(made.id);
  expect(read.durable_objects).toEqual({ namespace_id: namespaceId });
});
