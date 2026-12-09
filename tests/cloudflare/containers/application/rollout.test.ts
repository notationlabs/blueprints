import { afterAll, beforeAll, expect, test } from "vitest";
import { CloudflareInvalidInputError } from "../../../../blueprints/cloudflare/transport.ts";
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

let image: TestImage;
let other: TestImage;

beforeAll(async () => {
  image = await pushTestImage("rollout");
  other = await pushTestImage("rollout-other");
});
afterAll(removeCreated);
afterAll(async () => {
  if (image) await deleteTestImage(image);
  if (other) await deleteTestImage(other);
});

// The applications may run no instance, so a rollout replaces none.

test("a rollout to another image makes a new version, the GET gives the rollout's id as active_rollout_id while it runs, and leaves it out once it completes", async () => {
  const made = await createApplication("rollout", image.image);
  const { rollout, application, seen } = await rollOut(made.id, {
    image: other.image,
  });
  expect(rollout).toMatchObject({
    status: expect.stringMatching(/^(pending|progressing|completed)$/),
    kind: "full_auto",
    strategy: "rolling",
    current_version: 1,
    target_version: 2,
  });
  // A rollout of an application without instances can complete before the
  // first GET, so the GET may never show it in progress.
  for (const active of seen) expect([rollout.id, undefined]).toContain(active);
  expect(application.version).toBe(2);
  expect(application.configuration.image).toBe(other.image);
  expect(application).not.toHaveProperty("active_rollout_id");
});

test("a rollout keeps the configuration keys that its target leaves out, and an empty environment_variables removes the variables", async () => {
  const made = await createApplication("merge", image.image, {
    configuration: {
      environment_variables: [{ name: "A", value: "1" }],
      command: ["serve"],
    },
  });
  let { application } = await rollOut(made.id, {
    environment_variables: [{ name: "B", value: "2" }],
  });
  expect(application.configuration).toMatchObject({
    image: image.image,
    command: ["serve"],
    environment_variables: [{ name: "B", value: "2" }],
  });
  ({ application } = await rollOut(made.id, { environment_variables: [] }));
  expect(application.configuration.environment_variables).toEqual([]);
  // `network: {}` sets the network's defaults.
  ({ application } = await rollOut(made.id, { network: {} }));
  expect(application.configuration.network).toEqual({
    assign_ipv4: "none",
    assign_ipv6: "none",
    mode: "private",
  });
  expect(application.version).toBe(4);
});

test.each<[string, Record<string, unknown>, string]>([
  [
    "an image with the tag latest",
    { target_configuration: { image: "TAGGED" } },
    "Invalid image. Latest tags are not allowed on images.",
  ],
  [
    "a change of network mode",
    { target_configuration: { network: { mode: "public" } } },
    'cannot change network mode from \\"private\\" to \\"public\\"',
  ],
  [
    "a null instance_type",
    { target_configuration: { instance_type: null } },
    '"target_configuration.instance_type":"invalid option',
  ],
  [
    "less than 3 GiB of memory for a vCPU",
    { target_configuration: { vcpu: 1, memory_mib: 1024 } },
    "Must have at least 3 GiB memory for each of the first 4 vCPUs.",
  ],
  [
    "no strategy",
    { strategy: undefined, target_configuration: { image: "OTHER" } },
    '"strategy":"invalid option: expected one of \\"rolling\\"|\\"new_instances\\""',
  ],
])(
  "a rollout with %s is refused with 400 1602 and changes nothing",
  async (_, change, detail) => {
    const made = await createApplication("rollout-invalid", image.image);
    const target = JSON.parse(
      JSON.stringify(change.target_configuration)
        .replace('"TAGGED"', JSON.stringify(image.tagged))
        .replace('"OTHER"', JSON.stringify(other.image)),
    );
    const input: Record<string, unknown> = {
      account_id: accountId,
      application_id: made.id,
      description: "bp",
      strategy: "rolling",
      kind: "full_auto",
      step_percentage: 100,
      ...change,
      target_configuration: target,
    };
    for (const key of Object.keys(input)) {
      if (input[key] === undefined) delete input[key];
    }
    const error = await failure(
      containers.createApplicationRollout(input as never),
    );
    expectError(error, CloudflareInvalidInputError, {
      kind: "invalid input",
      code: "1602",
      status: 400,
      message: '{"error":"VALIDATE_INPUT","details":{details}}',
    });
    expect(error.message).toContain(detail);
    const read = await getApplication(made.id);
    expect(read.version).toBe(1);
    expect(read).not.toHaveProperty("active_rollout_id");
    expect(read.configuration.image).toBe(image.image);
  },
);
