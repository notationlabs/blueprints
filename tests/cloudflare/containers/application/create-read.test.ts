import { afterAll, beforeAll, expect, test } from "vitest";
import {
  accountId,
  containers,
  createApplication,
  deleteTestImage,
  getApplication,
  hostedNamespace,
  pushTestImage,
  removeCreated,
  removeWorkers,
  type TestImage,
} from "./helpers.ts";

let image: TestImage;

beforeAll(async () => {
  image = await pushTestImage("create-read");
});
afterAll(removeCreated);
afterAll(removeWorkers);
afterAll(async () => {
  if (image) await deleteTestImage(image);
});

test("a POST with a pinned image and a namespace answers the application with its defaults, and GET and the list read it", async () => {
  const { namespaceId } = await hostedNamespace("create");
  const made = await createApplication("create", image.image, {
    durable_objects: { namespace_id: namespaceId },
  });
  expect(made).toMatchObject({
    name: expect.stringMatching(/^bp-create-/),
    scheduling_policy: "default",
    instances: 0,
    max_instances: 0,
    version: 1,
    durable_objects: { namespace_id: namespaceId },
  });
  expect(made.id).toMatch(
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
  );
  // The defaults are those of the `lite` instance type, and the answer adds
  // members that the API model doesn't list.
  expect(made.configuration).toEqual({
    image: image.image,
    vcpu: 0.0625,
    memory: "256MiB",
    memory_mib: 256,
    disk: { size_mb: 2000, size: "2GB" },
    network: { assign_ipv4: "none", assign_ipv6: "none", mode: "private" },
    command: [],
    entrypoint: [],
    runtime: "firecracker",
  });
  for (const key of [
    "constraints",
    "observability",
    "rollout_active_grace_period",
    "active_rollout_id",
  ]) {
    expect(made).not.toHaveProperty(key);
  }

  const read = await getApplication(made.id);
  expect(read).toMatchObject({
    id: made.id,
    account_id: accountId,
    name: made.name,
    version: 1,
    configuration: made.configuration,
    durable_objects: { namespace_id: namespaceId },
    health: { errors: [], instances: expect.any(Object) },
  });
  expect(read.created_at).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  expect(read.updated_at).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  for (const key of ["constraints", "observability", "active_rollout_id"]) {
    expect(read).not.toHaveProperty(key);
  }

  const listed = await containers.listApplications({
    account_id: accountId,
    name: made.name,
  });
  expect(listed.result.map((a) => a.id)).toEqual([made.id]);
  expect(listed.result[0]).toMatchObject({
    name: made.name,
    durable_objects: { namespace_id: namespaceId },
    configuration: { image: image.image, memory_mib: 256 },
  });
});

test("a POST with every configuration field answers them as sent, without instance_type, whose sizes it gives as vcpu, memory_mib and disk", async () => {
  const { namespaceId } = await hostedNamespace("full");
  const configuration = {
    instance_type: "basic",
    environment_variables: [{ name: "A", value: "1" }],
    command: ["serve"],
    entrypoint: ["/bp"],
    network: { assign_ipv4: "none", assign_ipv6: "none", mode: "private" },
    authorized_keys: [
      {
        name: "bp",
        public_key:
          "ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIBp7bLbqZmFqJw7cYvJ6M0hXx0F3K6mQkqZ6mNv0Ywq1",
      },
    ],
    observability: { logs: { enabled: true } },
  };
  const made = await createApplication("full", image.image, {
    max_instances: 0,
    rollout_active_grace_period: 5,
    constraints: {
      regions: ["WEUR", "EEUR"],
      jurisdiction: "eu",
      tiers: [1, 2],
    },
    durable_objects: { namespace_id: namespaceId },
    configuration,
  });
  const read = await getApplication(made.id);
  for (const application of [made, read]) {
    expect(application).toMatchObject({
      rollout_active_grace_period: 5,
      constraints: {
        regions: ["WEUR", "EEUR"],
        jurisdiction: "eu",
        tiers: [1, 2],
      },
    });
    const { instance_type, ...rest } = configuration;
    expect(application.configuration).toMatchObject({
      ...rest,
      image: image.image,
      vcpu: 0.25,
      memory_mib: 1024,
      disk: { size_mb: 4000 },
    });
    expect(application.configuration).not.toHaveProperty("instance_type");
  }
});

test("a POST names the namespace by script_name and class_name, and the application stores the namespace's id", async () => {
  const { worker, namespaceId } = await hostedNamespace("script");
  const made = await createApplication("script", image.image, {
    durable_objects: { script_name: worker, class_name: "K" },
  });
  expect(made.durable_objects).toEqual({ namespace_id: namespaceId });
  expect((await getApplication(made.id)).durable_objects).toEqual({
    namespace_id: namespaceId,
  });
});

test("a POST without durable_objects creates an application with no namespace", async () => {
  const made = await createApplication("no-namespace", image.image);
  expect(made).not.toHaveProperty("durable_objects");
  expect(await getApplication(made.id)).not.toHaveProperty("durable_objects");
});

test("the list filters by name and by image, and pages with per_page and page_token", async () => {
  // A list of the account's applications would include those of other
  // workloads, so each list here is filtered to the test's own.
  const first = await createApplication("list", image.image);
  const second = await createApplication("list", image.image);
  const byName = await containers.listApplications({
    account_id: accountId,
    name: second.name,
  });
  expect(byName.result.map((a) => a.id)).toEqual([second.id]);
  const none = await containers.listApplications({
    account_id: accountId,
    name: `${first.name}-none`,
  });
  expect(none.result).toEqual([]);

  const page1 = await containers.listApplications({
    account_id: accountId,
    image: image.image,
    per_page: 1,
  });
  expect(page1.result).toHaveLength(1);
  expect(page1.result_info).toMatchObject({
    per_page: 1,
    next_page_token: expect.any(String),
  });
  const page2 = await containers.listApplications({
    account_id: accountId,
    image: image.image,
    per_page: 1,
    page_token: page1.result_info.next_page_token,
  });
  expect(page2.result).toHaveLength(1);
  expect(page2.result_info.page_token).toBe(page1.result_info.next_page_token);
  expect(new Set([...page1.result, ...page2.result].map((a) => a.id))).toEqual(
    new Set([first.id, second.id]),
  );
});

test("a POST without max_instances creates an application that the GET returns without it", async () => {
  const made = await createApplication("no-max", image.image, {
    max_instances: undefined,
  });
  expect(made).not.toHaveProperty("max_instances");
  expect(await getApplication(made.id)).not.toHaveProperty("max_instances");
});
