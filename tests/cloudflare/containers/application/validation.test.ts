import { afterAll, beforeAll, expect, test } from "vitest";
import {
  CloudflareAlreadyExistsError,
  CloudflareInvalidInputError,
} from "../../../../blueprints/cloudflare/transport.ts";
import {
  accountId,
  containers,
  createApplication,
  deleteTestImage,
  expectError,
  refusedCreate,
  refusedRawCreate,
  pushTestImage,
  removeCreated,
  type TestImage,
} from "./helpers.ts";
import { applicationName } from "../helpers.ts";

let image: TestImage;

beforeAll(async () => {
  image = await pushTestImage("validation");
});
afterAll(removeCreated);
afterAll(async () => {
  if (image) await deleteTestImage(image);
});

const invalid = {
  kind: "invalid input",
  code: "1602",
  status: 400,
  message: '{"error":"VALIDATE_INPUT","details":{details}}',
} as const;

// The body of a POST without a namespace, with `change` applied. A key whose
// value is undefined is left out.
function body(change: (body: Record<string, any>) => void) {
  const b: Record<string, any> = {
    account_id: accountId,
    name: applicationName("invalid"),
    scheduling_policy: "default",
    instances: 0,
    max_instances: 0,
    configuration: { image: image.image },
  };
  change(b);
  return b;
}

// Throws when the list has an application named `name`, which a refused POST
// must not have made.
async function expectNone(name: string) {
  const listed = await containers.listApplications({
    account_id: accountId,
    name,
  });
  expect(listed.result).toEqual([]);
}

test.each<[string, (b: Record<string, any>) => void, string]>([
  [
    "a name longer than 253 bytes",
    (b) => (b.name = `bp-${"a".repeat(251)}`),
    "exceeds the limit of 253 bytes",
  ],
  // The guard lets a POST without a namespace use the names that can't
  // start with `bp-`.
  [
    "an empty name",
    (b) => (b.name = ""),
    '"name":"Empty application names are not allowed"',
  ],
  [
    "a name that starts with a dash",
    (b) => (b.name = `-${b.name}`),
    '"name":"An application name must not start with a dash"',
  ],
  [
    "a name that starts with a digit",
    (b) => (b.name = `0${b.name}`),
    '"name":"An application name must not start with a digit"',
  ],
  [
    "a name that ends with a dash",
    (b) => (b.name = `${b.name}-`),
    '"name":"An application name must not end with a dash"',
  ],
  [
    "a name with two dashes in a row",
    (b) => (b.name = b.name.replace("bp-", "bp--")),
    'has two consecutive dashes"',
  ],
  [
    "instance_type next to vcpu and memory_mib",
    (b) =>
      Object.assign(b.configuration, {
        instance_type: "basic",
        vcpu: 1,
        memory_mib: 3072,
      }),
    "vCPU, memory, and disk cannot be set independently when an instance type is specified.",
  ],
  [
    "instance_type next to disk",
    (b) =>
      Object.assign(b.configuration, {
        instance_type: "basic",
        disk: { size_mb: 4000 },
      }),
    "vCPU, memory, and disk cannot be set independently when an instance type is specified.",
  ],
  [
    "vcpu below 1 without an instance type",
    (b) => Object.assign(b.configuration, { vcpu: 0.5, memory_mib: 2048 }),
    "Custom instance types must have 1 vCPU or more.",
  ],
  [
    "less than 3 GiB of memory for a vCPU",
    (b) => Object.assign(b.configuration, { vcpu: 1, memory_mib: 1024 }),
    "Must have at least 3 GiB memory for each of the first 4 vCPUs.",
  ],
  // Without vcpu or memory_mib, a disk makes a custom size with the default
  // 1/16 vCPU and 256 MiB.
  [
    "disk without vcpu and memory_mib",
    (b) => Object.assign(b.configuration, { disk: { size_mb: 4000 } }),
    '"vcpu":"Custom instance types must have 1 vCPU or more. For under 1 vCPU, use the pre-set instance types."',
  ],
  [
    "disk and memory_mib without vcpu",
    (b) =>
      Object.assign(b.configuration, {
        memory_mib: 3072,
        disk: { size_mb: 4000 },
      }),
    '"vcpu":"Custom instance types must have 1 vCPU or more. For under 1 vCPU, use the pre-set instance types."',
  ],
  [
    "disk and vcpu without memory_mib",
    (b) => Object.assign(b.configuration, { vcpu: 1, disk: { size_mb: 4000 } }),
    "Must have at least 3 GiB memory for each of the first 4 vCPUs.",
  ],
  [
    "a disk below 512 MB",
    (b) =>
      Object.assign(b.configuration, {
        vcpu: 1,
        memory_mib: 3072,
        disk: { size_mb: 100 },
      }),
    '"disk.size":"Should be at least 512MB"',
  ],
  [
    "a region outside the jurisdiction",
    (b) => (b.constraints = { jurisdiction: "eu", regions: ["ENAM"] }),
    "Region ENAM is not allowed in jurisdiction eu. Valid regions are: EEUR, WEUR",
  ],
  [
    "only regions with limited capacity",
    (b) => (b.constraints = { regions: ["ME", "OC", "AFR"] }),
    "Regions ME, OC, AFR have limited capacity, and require additional capabilities. Please include other regions or contact support.",
  ],
  [
    "null environment_variables",
    (b) => (b.configuration.environment_variables = null),
    "invalid input: expected array, received null",
  ],
  [
    "an instance_type that doesn't exist",
    (b) => (b.configuration.instance_type = "huge"),
    'invalid option: expected one of \\"lite\\"|\\"basic\\"|\\"standard-1\\"|\\"standard-2\\"|\\"standard-3\\"|\\"standard-4\\"|\\"standard\\"|\\"dev\\"',
  ],
  [
    "an image with the tag latest",
    (b) => (b.configuration.image = image.tagged),
    "Invalid image. Latest tags are not allowed on images.",
  ],
  [
    "an image in another account's Cloudflare registry",
    (b) =>
      (b.configuration.image = `registry.cloudflare.com/${"0".repeat(32)}/bp-none@sha256:${"0".repeat(64)}`),
    "cross-account images require experimental_runtime",
  ],
  [
    "both observability and configuration.observability",
    (b) => {
      b.observability = { logs: { enabled: true } };
      b.configuration.observability = { logs: { enabled: true } };
    },
    "cannot define both observability and configuration.observability",
  ],
  [
    "no instances",
    (b) => delete b.instances,
    '"instances":"invalid input: expected number, received undefined"',
  ],
])(
  "a POST with %s is refused with 400 1602 and creates nothing",
  async (_, change, detail) => {
    const input = body(change);
    const error = await refusedCreate(input);
    expectError(error, CloudflareInvalidInputError, invalid);
    expect(error.message).toContain(detail);
    await expectNone(input.name);
  },
);

test("a POST accepts a name with uppercase letters, an underscore or a dot, and keeps it as it is", async () => {
  for (const label of ["Upper", "under_score", "do.t"]) {
    const made = await createApplication(label, image.image);
    expect(made.name).toMatch(new RegExp(`^bp-${label.replace(".", "\\.")}-`));
    const listed = await containers.listApplications({
      account_id: accountId,
      name: made.name,
    });
    expect(listed.result.map((a) => a.name)).toEqual([made.name]);
  }
});

test("a POST with the name of another application is refused with 400 1602 and creates nothing", async () => {
  const first = await createApplication("duplicate", image.image);
  const error = await refusedCreate(body((b) => (b.name = first.name)));
  expectError(error, CloudflareAlreadyExistsError, {
    kind: "already exists",
    code: "1602",
    status: 400,
    message:
      "Invalid input: An application with the name {name} already exists in this account (ID: {id}).",
  });
  expect(error.message).toContain(`(ID: ${first.id})`);
  const listed = await containers.listApplications({
    account_id: accountId,
    name: first.name,
  });
  expect(listed.result.map((a) => a.id)).toEqual([first.id]);
});

test("a POST with an image digest that the registry doesn't have is refused with 400 1601", async () => {
  const input = body(
    (b) =>
      (b.configuration.image = image.image.replace(
        /@sha256:.*/,
        `@sha256:${"0".repeat(64)}`,
      )),
  );
  const error = await refusedCreate(input);
  expectError(error, CloudflareInvalidInputError, {
    kind: "invalid input",
    code: "1601",
    status: 400,
    message:
      '{"error":"IMAGE_REGISTRY_DOESNT_CONTAIN_IMAGE","details":{details}}',
  });
  await expectNone(input.name);
});

test("a POST with a key that the API doesn't know is refused with 400 1602 and creates nothing", async () => {
  // The client sends only the names in the blueprint, so the body is sent
  // with the transport.
  const { account_id, ...input } = body((b) => (b.nope = 1));
  const error = await refusedRawCreate(input);
  expect(error).toMatchObject({ code: "1602", status: 400 });
  expect(error.message).toBe(
    '{"error":"VALIDATE_INPUT","details":{".":"unrecognized key: \\"nope\\""}}',
  );
  await expectNone(input.name as string);
});
