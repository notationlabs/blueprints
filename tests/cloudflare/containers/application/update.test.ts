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
  hostedNamespace,
  pushTestImage,
  removeCreated,
  removeWorkers,
  type TestImage,
} from "./helpers.ts";
import { call } from "../guard.ts";

let image: TestImage;
let other: TestImage;

beforeAll(async () => {
  image = await pushTestImage("update");
  other = await pushTestImage("update-other");
});
afterAll(removeCreated);
afterAll(removeWorkers);
afterAll(async () => {
  if (image) await deleteTestImage(image);
  if (other) await deleteTestImage(other);
});

const patch = (id: string, body: Record<string, unknown>) =>
  containers.modifyApplication({
    account_id: accountId,
    application_id: id,
    ...body,
  } as never);

// A PATCH with `body` as it is, with the transport, which sends keys that the
// client leaves out.
const rawPatch = (id: string, body: Record<string, unknown>) =>
  call<{ result: Record<string, any> }>(
    "PATCH /accounts/{account_id}/containers/applications/{application_id}",
    { path: { account_id: accountId, application_id: id }, body },
  );

test("a PATCH changes max_instances, rollout_active_grace_period and observability, and keeps what it leaves out", async () => {
  const made = await createApplication("patch", image.image, {
    constraints: { regions: ["WEUR"], tiers: [1, 2] },
  });
  const answer = await patch(made.id, { max_instances: 1 });
  expect(answer.max_instances).toBe(1);
  await patch(made.id, { rollout_active_grace_period: 5 });
  await patch(made.id, { observability: { logs: { enabled: true } } });
  await patch(made.id, { max_instances: 0 });
  const read = await getApplication(made.id);
  expect(read).toMatchObject({
    max_instances: 0,
    rollout_active_grace_period: 5,
    constraints: { regions: ["WEUR"], tiers: [1, 2] },
    observability: { logs: { enabled: true } },
    version: 1,
    configuration: { image: image.image },
  });
});

test("a PATCH replaces constraints as a whole", async () => {
  const made = await createApplication("constraints", image.image, {
    constraints: { regions: ["WEUR", "EEUR"], tiers: [1, 2] },
  });
  await patch(made.id, { constraints: { jurisdiction: "eu" } });
  expect((await getApplication(made.id)).constraints).toEqual({
    jurisdiction: "eu",
  });
  await patch(made.id, { constraints: { regions: ["WEUR"] } });
  expect((await getApplication(made.id)).constraints).toEqual({
    regions: ["WEUR"],
  });
  await patch(made.id, { constraints: {} });
  expect((await getApplication(made.id)).constraints).toEqual({});
});

test("a PATCH sets configuration.authorized_keys and configuration.wrangler_ssh without a new version", async () => {
  const made = await createApplication("ssh", image.image);
  const key = {
    name: "bp",
    public_key:
      "ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIBp7bLbqZmFqJw7cYvJ6M0hXx0F3K6mQkqZ6mNv0Ywq1",
  };
  await patch(made.id, {
    configuration: {
      authorized_keys: [key],
      wrangler_ssh: { enabled: true, port: 22 },
    },
  });
  const read = await getApplication(made.id);
  expect(read.version).toBe(1);
  expect(read.configuration).toMatchObject({
    image: image.image,
    authorized_keys: [key],
    wrangler_ssh: { enabled: true, port: 22 },
  });
});

test("a PATCH ignores name and configuration.image", async () => {
  const made = await createApplication("ignored", image.image);
  const answer = await rawPatch(made.id, {
    name: `${made.name}-renamed`,
    configuration: { image: other.image },
  });
  expect(answer.result).toMatchObject({
    name: made.name,
    configuration: { image: image.image },
  });
  const read = await getApplication(made.id);
  expect(read).toMatchObject({
    name: made.name,
    version: 1,
    configuration: { image: image.image },
  });
});

test.each<[string, Record<string, unknown>, string]>([
  [
    "durable_objects",
    { durable_objects: { namespace_id: "0".repeat(32) } },
    'unrecognized key: \\"durable_objects\\"',
  ],
  ["an unknown key", { nope: 1 }, 'unrecognized key: \\"nope\\"'],
  [
    "a negative max_instances",
    { max_instances: -1 },
    '"max_instances":"must be greater than or equal to 0"',
  ],
])(
  "a PATCH with %s is refused with 400 1602 and changes nothing",
  async (_, body, detail) => {
    const { namespaceId } = await hostedNamespace("patch-invalid");
    const made = await createApplication("patch-invalid", image.image, {
      durable_objects: { namespace_id: namespaceId },
    });
    const error = await failure(rawPatch(made.id, body));
    expect(error).toMatchObject({ code: "1602", status: 400 });
    expect(error.message).toContain(detail);
    if ("max_instances" in body) {
      expectError(
        await failure(patch(made.id, body)),
        CloudflareInvalidInputError,
        {
          kind: "invalid input",
          code: "1602",
          status: 400,
          message: '{"error":"VALIDATE_INPUT","details":{details}}',
        },
      );
    }
    const read = await getApplication(made.id);
    expect(read).toMatchObject({
      max_instances: 0,
      durable_objects: { namespace_id: namespaceId },
    });
  },
);
