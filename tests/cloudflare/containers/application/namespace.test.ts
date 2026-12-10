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
  doBinding,
  live,
  modules,
  settledNamespaces,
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
  refusedCreate,
  removeCreated,
  removeWorkers,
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
