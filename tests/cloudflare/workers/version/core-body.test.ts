import { test, expect, beforeAll, afterAll } from "vitest";
import { CloudflareInvalidInputError } from "../../../../blueprints/cloudflare/transport.ts";
import {
  COMPATIBILITY_DATE,
  createVersion,
  createWorker,
  expectError,
  failure,
  getVersion,
  live,
  modules,
  okCode,
  removeWorkers,
  workerName,
  type Version,
} from "../helpers.ts";
import { eventually } from "./core-helpers.ts";

// Each refusal is sent to the Worker `refused`. The last test creates a
// version there and finds that its number follows the first version's, so
// that none of the refused requests created a version.

const refused = workerName("core-refused");
const accepted = workerName("core-accepted");
const { modules: files } = modules(okCode);
let first: Version;

beforeAll(async () => {
  await createWorker(refused);
  await createWorker(accepted);
  first = await createVersion(refused, modules(okCode), { deploy: false });
});

afterAll(removeWorkers);

const invalid = (message: string) => ({
  kind: "invalid input",
  code: "10021",
  status: 400,
  message,
});

const noMainModule = invalid(
  "multipart uploads must contain a readable body_part, main_module, or assets",
);
const noSuchModule = invalid("Uncaught Error: No such module: {module}\n");

test("a version without main_module is refused", async () => {
  expectError(
    await failure(createVersion(refused, { modules: files })),
    CloudflareInvalidInputError,
    noMainModule,
  );
});

test("a version without main_module or modules is refused", async () => {
  expectError(
    await failure(createVersion(refused, {})),
    CloudflareInvalidInputError,
    noMainModule,
  );
});

test("a version with main_module and without modules is refused, as it has no such module", async () => {
  const error = await failure(
    createVersion(refused, { main_module: "index.mjs" }),
  );
  expectError(error, CloudflareInvalidInputError, noSuchModule);
  expect(error.message).toBe("Uncaught Error: No such module: index.mjs\n");
});

test("a version whose main_module isn't one of its modules is refused", async () => {
  const error = await failure(
    createVersion(refused, { main_module: "main.mjs", modules: files }),
  );
  expectError(error, CloudflareInvalidInputError, noSuchModule);
  expect(error.message).toBe("Uncaught Error: No such module: main.mjs\n");
});

test("a compatibility_date in the future is refused", async () => {
  expectError(
    await failure(
      createVersion(refused, {
        ...modules(okCode),
        compatibility_date: "2099-01-01",
      }),
    ),
    CloudflareInvalidInputError,
    invalid("Can't set compatibility date in the future: {compatibility_date}"),
  );
});

test("a malformed compatibility_date is refused", async () => {
  expectError(
    await failure(
      createVersion(refused, {
        ...modules(okCode),
        compatibility_date: "yesterday",
      }),
    ),
    CloudflareInvalidInputError,
    invalid("Invalid compatibility date: {compatibility_date}"),
  );
});

test("an unknown compatibility flag is refused", async () => {
  expectError(
    await failure(
      createVersion(refused, {
        ...modules(okCode),
        compatibility_flags: ["no_such_flag"],
      }),
    ),
    CloudflareInvalidInputError,
    invalid("No such compatibility flag: {flag}"),
  );
});

test("a workers/tag longer than 100 bytes is refused", async () => {
  expectError(
    await failure(
      createVersion(refused, {
        ...modules(okCode),
        annotations: { "workers/tag": "x".repeat(101) },
      }),
    ),
    CloudflareInvalidInputError,
    invalid("annotations exceed limit: workers/tag exceeds maximum length 100"),
  );
});

test("exports and migrations in one request are refused", async () => {
  expectError(
    await failure(
      createVersion(refused, {
        ...modules(okCode),
        exports: { A: live },
        migrations: { new_tag: "v1", new_sqlite_classes: ["A"] },
      }),
    ),
    CloudflareInvalidInputError,
    {
      kind: "invalid input",
      code: "100400",
      status: 400,
      message:
        "`exports` and `migrations` are mutually exclusive; please specify only one.",
    },
  );
});

test("bindings and env in one request are refused", async () => {
  expectError(
    await failure(
      createVersion(refused, {
        ...modules(okCode),
        bindings: [{ type: "plain_text", name: "P", text: "p" }],
        env: { P: { type: "plain_text", text: "p" } },
      }),
    ),
    CloudflareInvalidInputError,
    invalid("cannot specify both 'env' and 'bindings'"),
  );
});

test("the refused requests created no version", async () => {
  const next = await createVersion(refused, modules(okCode), { deploy: false });
  expect(next.number).toBe(first.number + 1);
});

test("a version without compatibility_date is created, and reads back without one", async () => {
  const version = await createVersion(
    accepted,
    { ...modules(okCode), compatibility_date: undefined },
    { deploy: false },
  );
  expect(version).not.toHaveProperty("compatibility_date");
  expect(
    await eventually(() => getVersion(accepted, version.id)),
  ).not.toHaveProperty("compatibility_date");
});

test("a version with only env has the bindings that the same bindings list gives", async () => {
  const fromEnv = await createVersion(
    accepted,
    { ...modules(okCode), env: { P: { type: "plain_text", text: "p" } } },
    { deploy: false },
  );
  const fromBindings = await createVersion(
    accepted,
    {
      ...modules(okCode),
      bindings: [{ type: "plain_text", name: "P", text: "p" }],
    },
    { deploy: false },
  );
  expect(fromEnv.bindings).toEqual([
    { type: "plain_text", name: "P", text: "p" },
  ]);
  expect(fromEnv.bindings).toEqual(fromBindings.bindings);
  expect(fromEnv.env).toEqual({ P: { type: "plain_text", text: "p" } });
  expect(fromBindings.env).toEqual(fromEnv.env);
});

test("limits.cpu_ms, placement and cache_options are accepted and read back", async () => {
  const version = await createVersion(
    accepted,
    {
      ...modules(okCode),
      limits: { cpu_ms: 100 },
      placement: { mode: "smart" },
      cache_options: { enabled: true },
    },
    { deploy: false },
  );
  const read = await eventually(() => getVersion(accepted, version.id));
  expect(read.limits).toEqual({ cpu_ms: 100 });
  expect(read.placement).toEqual({ mode: "smart" });
  // The read adds cross_version_cache, which the request left out.
  expect(read.cache_options).toEqual({
    enabled: true,
    cross_version_cache: false,
  });
  expect(read.compatibility_date).toBe(COMPATIBILITY_DATE);
});
