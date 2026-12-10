import { afterAll, beforeAll, expect, test } from "vitest";
import { CloudflareInvalidInputError } from "../../../../blueprints/cloudflare/transport.ts";
import { call } from "../guard.ts";
import {
  accountId,
  containers,
  createApplication,
  deleteTestImage,
  expectError,
  failure,
  getApplication,
  pushTestImage,
  removeCreated,
  rollOut,
  type TestImage,
} from "./helpers.ts";

// What a configuration change does with `disk` when it isn't sent next to
// `vcpu` and `memory_mib`. The POST's refusals are in validation.test.ts. The
// applications run no instance, so the disk that they end up with is read
// from the application and from the rollout's target configuration.

let image: TestImage;

beforeAll(async () => {
  image = await pushTestImage("disk");
});
afterAll(removeCreated);
afterAll(async () => {
  if (image) await deleteTestImage(image);
});

const custom = { vcpu: 1, memory_mib: 3072 };

test("a POST and a rollout with disk next to vcpu and memory_mib apply the disk, and a later rollout with disk alone keeps vcpu and memory_mib and applies the disk", async () => {
  const made = await createApplication("disk-custom", image.image, {
    configuration: { ...custom, disk: { size_mb: 4000 } },
  });
  expect((await getApplication(made.id)).configuration).toMatchObject({
    ...custom,
    disk: { size_mb: 4000 },
  });
  let { rollout, application } = await rollOut(made.id, {
    ...custom,
    disk: { size_mb: 6000 },
  });
  expect(rollout.target_configuration).toMatchObject({
    disk: { size_mb: 6000 },
  });
  expect(application.version).toBe(2);
  expect(application.configuration).toMatchObject({
    ...custom,
    disk: { size_mb: 6000 },
  });
  ({ rollout, application } = await rollOut(made.id, {
    disk: { size_mb: 5000 },
  }));
  expect(rollout.target_configuration).toMatchObject({
    disk: { size_mb: 5000 },
  });
  expect(application.version).toBe(3);
  expect(application.configuration).toMatchObject({
    ...custom,
    disk: { size_mb: 5000 },
  });
});

test("a rollout with disk but without vcpu and memory_mib, of an application with the default sizes, is refused with 400 1602 and changes nothing", async () => {
  const made = await createApplication("disk-lite", image.image);
  const error = await failure(
    containers.createApplicationRollout({
      account_id: accountId,
      application_id: made.id,
      description: "bp",
      strategy: "rolling",
      kind: "full_auto",
      step_percentage: 100,
      target_configuration: { disk: { size_mb: 4000 } },
    } as never),
  );
  expectError(error, CloudflareInvalidInputError, {
    kind: "invalid input",
    code: "1602",
    status: 400,
    message: '{"error":"VALIDATE_INPUT","details":{details}}',
  });
  expect(error.message).toContain(
    '"vcpu":"Custom instance types must have 1 vCPU or more. For under 1 vCPU, use the pre-set instance types."',
  );
  const read = await getApplication(made.id);
  expect(read.version).toBe(1);
  expect(read).not.toHaveProperty("active_rollout_id");
  expect(read.configuration).toMatchObject({
    vcpu: 0.0625,
    memory_mib: 256,
    disk: { size_mb: 2000 },
  });
});

test("a rollout with disk next to instance_type is accepted and ignores the disk: the application gets the type's disk", async () => {
  const made = await createApplication("disk-type", image.image, {
    configuration: { ...custom, disk: { size_mb: 5000 } },
  });
  const { rollout, application } = await rollOut(made.id, {
    instance_type: "basic",
    disk: { size_mb: 7000 },
  });
  // `basic` is 1/4 vCPU, 1 GiB and 4 GB.
  const basic = { vcpu: 0.25, memory_mib: 1024, disk: { size_mb: 4000 } };
  expect(rollout.target_configuration).toMatchObject(basic);
  expect(application.version).toBe(2);
  expect(application.configuration).toMatchObject(basic);
});

test("a PATCH with configuration.disk is accepted and ignores it", async () => {
  const made = await createApplication("disk-patch", image.image);
  const answer = await call<{
    success: boolean;
    result: { version: number; configuration: { disk: unknown } };
  }>("PATCH /accounts/{account_id}/containers/applications/{application_id}", {
    path: { account_id: accountId, application_id: made.id },
    body: { configuration: { disk: { size_mb: 4000 } } },
  });
  expect(answer.success).toBe(true);
  expect(answer.result).toMatchObject({
    version: 1,
    configuration: { disk: { size_mb: 2000 } },
  });
  const read = await getApplication(made.id);
  expect(read.version).toBe(1);
  expect(read).not.toHaveProperty("active_rollout_id");
  expect(read.configuration.disk).toMatchObject({ size_mb: 2000 });
});
