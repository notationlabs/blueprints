import { afterEach, expect, expectTypeOf, test, vi } from "vitest";
import { errorMetadata, matchError } from "@notation/blueprints-core";
import {
  answerMethod,
  CloudflareClient,
} from "../../blueprints/cloudflare/client.ts";
import { KV } from "../../blueprints/cloudflare/kv.ts";
import type {
  CreateIndexInput,
  GetIndexOutput,
  GetVectorsByIdsOutput,
  QueryVectorsInput,
  QueryVectorsOutput,
} from "../../blueprints/cloudflare/vectorize.ts";
import type {
  CreateAccountTokenOutput,
  GetAccountTokenOutput,
  ListAccountTokensOutput,
  UpdateAccountTokenOutput,
} from "../../blueprints/cloudflare/tokens.ts";
import { R2 } from "../../blueprints/cloudflare/r2.ts";
import type {
  GetBucketLifecycleOutput,
  GetBucketLockOutput,
  PutBucketLifecycleInput,
  PutBucketLockInput,
} from "../../blueprints/cloudflare/r2.ts";
import type {
  GetApplicationOutput,
  ListApplicationsOutput,
} from "../../blueprints/cloudflare/containers.ts";
import { Workers } from "../../blueprints/cloudflare/workers.ts";
import {
  Workflows,
  type GetInstanceOutput,
  type GetInstanceStepOutput,
  type GetVersionGraphOutput,
  type ListInstancesOutput,
} from "../../blueprints/cloudflare/workflows.ts";
import type { CreateVersionInput } from "../../blueprints/cloudflare/workers.ts";
import {
  CloudflareAlreadyExistsError,
  CloudflareCancelledError,
  CloudflareError,
  CloudflareInvalidInputError,
  CloudflareNetworkError,
  CloudflareNotFoundError,
  CloudflarePermissionError,
  CloudflarePreconditionError,
  CloudflareQuotaExceededError,
  CloudflareTimeoutError,
  CloudflareUnavailableError,
} from "../../blueprints/cloudflare/index.ts";

afterEach(() => {
  vi.unstubAllGlobals();
});

const DELETE = "DELETE /accounts/{account_id}/r2/buckets/{bucket_name}";
const bucket = { account_id: "a", bucket_name: "b" };

// Stubs fetch to answer every request with Cloudflare's error envelope.
function answer(status: number, code: number, message: string) {
  const fetch = vi.fn(
    async (_href: string, _init: RequestInit) =>
      new Response(
        JSON.stringify({
          success: false,
          errors: [{ code, message }],
          messages: [],
          result: null,
        }),
        { status },
      ),
  );
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

// Stubs fetch to answer every request with `body`, a successful envelope.
function succeed(body: object) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(JSON.stringify(body), { status: 200 })),
  );
}

test("a method returns the result of Cloudflare's answer, without its success, errors or messages", async () => {
  const bucketResult = {
    name: "b",
    creation_date: "2026-01-01T00:00:00.000Z",
    location: "WEUR",
    storage_class: "Standard",
    jurisdiction: "default",
  } as const;
  succeed({ success: true, errors: [], messages: [], result: bucketResult });
  const r2 = new R2({ token: "t" });
  const got = await r2.getBucket(bucket);
  expect(got).toEqual(bucketResult);
  expectTypeOf(got).not.toHaveProperty("result");
  expectTypeOf(got).toHaveProperty("storage_class");
});

test("a list whose answer has result_info returns { result, result_info }", async () => {
  const result = { buckets: [{ name: "b", creation_date: "d" }] };
  const result_info = { cursor: "c", per_page: 1, total_count: 2 };
  succeed({ success: true, errors: [], messages: [], result, result_info });
  const r2 = new R2({ token: "t" });
  const page = await r2.listBuckets({ account_id: "a" });
  expect(page).toEqual({ result, result_info });
  expectTypeOf(page).toEqualTypeOf<{
    result: { buckets: Array<{ name: string; creation_date: string }> };
    result_info: { cursor?: string; per_page?: number; total_count: number };
  }>();
});

test("an error that a call's blueprint lists is thrown with its kind's class, its entry and the call's details", async () => {
  answer(404, 10006, "The specified bucket does not exist.");
  const r2 = new R2({ token: "t" });
  const error = await r2.deleteBucket(bucket).catch((e: unknown) => e);

  expect(error).toBeInstanceOf(CloudflareNotFoundError);
  expect(error).toBeInstanceOf(CloudflareError);
  const cloudflare = error as CloudflareNotFoundError;
  expect(cloudflare.name).toBe("CloudflareNotFoundError");
  expect(cloudflare.message).toBe("The specified bucket does not exist.");
  expect(cloudflare.call).toBe(DELETE);
  expect(cloudflare.path).toBe("/accounts/a/r2/buckets/b");
  expect(cloudflare.status).toBe(404);
  expect(cloudflare.code).toBe("10006");
  const entry = {
    kind: "not found",
    code: "10006",
    status: 404,
    message: "The specified bucket does not exist.",
  };
  expect(cloudflare.matched).toEqual(entry);
  expect(matchError(error)).toEqual(entry);
  expect(matchError(error, r2.deleteBucket)).toEqual(entry);
  expect(matchError(error, r2.getBucket)).toBeUndefined();
  expect(matchError(error, [r2.getBucket, r2.deleteBucket])).toEqual(entry);
  expect(matchError(error, [r2.getBucket, r2.putBucket])).toBeUndefined();
  // Another client's method has the same call.
  expect(matchError(error, new R2().deleteBucket)).toEqual(entry);
  const metadata = {
    provider: "Cloudflare",
    call: DELETE,
    method: "DELETE",
    path: "/accounts/a/r2/buckets/b",
    status: 404,
    code: "10006",
  };
  expect(errorMetadata(error)).toEqual(metadata);
  expect((error as CloudflareError).metadata).toEqual(metadata);
});

test("matchError narrows to the errors of the client's methods", () => {
  const r2 = new R2();
  const known = (error: unknown) => matchError(error, r2.deleteBucket);
  expectTypeOf<NonNullable<ReturnType<typeof known>>["code"]>().toEqualTypeOf<
    "10006" | "10008" | "10034" | "10000" | "9106" | "10040"
  >();
  const lock = (error: unknown) => matchError(error, r2.putBucketLock);
  const either = (error: unknown) =>
    matchError(error, [r2.deleteBucket, r2.putBucketLock]);
  expectTypeOf<ReturnType<typeof either>>().toEqualTypeOf<
    ReturnType<typeof known> | ReturnType<typeof lock>
  >();
  // A kind that none of the calls lists is a type error.
  // @ts-expect-error
  known(undefined)?.kind === "already exists";
});

// An answer that matches an entry of each kind, and the method whose call
// lists the entry.
const kinds = [
  {
    kind: "not found",
    Class: CloudflareNotFoundError,
    method: "deleteBucket",
    status: 404,
    code: 10006,
    message: "The specified bucket does not exist.",
  },
  {
    kind: "already exists",
    Class: CloudflareAlreadyExistsError,
    method: "createBucket",
    status: 409,
    code: 10004,
    message: "The bucket you tried to create already exists, and you own it.",
  },
  {
    kind: "refused",
    Class: CloudflarePreconditionError,
    method: "deleteBucket",
    status: 409,
    code: 10008,
    message: "The bucket you tried to delete (b) is not empty (account a).",
  },
  {
    kind: "retry",
    Class: CloudflareUnavailableError,
    method: "createBucket",
    status: 409,
    code: 10073,
    message: "Bucket was deleted at 1; same-name recreation is blocked until 2",
  },
  {
    kind: "quota",
    Class: CloudflareQuotaExceededError,
    method: "createBucket",
    status: 400,
    code: 10009,
    message: "Too many buckets",
  },
  {
    kind: "invalid input",
    Class: CloudflareInvalidInputError,
    method: "createBucket",
    status: 400,
    code: 10005,
    message: "The specified bucket name is not valid.",
  },
  {
    kind: "permission",
    Class: CloudflarePermissionError,
    method: "deleteBucket",
    status: 403,
    code: 10000,
    message: "Authentication error",
  },
] as const;

test.for(kinds)(
  "an answer that matches an entry of kind $kind throws its class",
  async ({ kind, Class, method, status, code, message }) => {
    answer(status, code, message);
    const r2 = new R2({ token: "t" });
    // Each method takes an object with these fields.
    const send = r2[method] as (input: object) => Promise<unknown>;
    const error = await send({ ...bucket, name: "b" }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(Class);
    expect((error as Error).name).toBe(Class.name);
    expect(matchError(error, r2[method])?.kind).toBe(kind);
    for (const other of kinds) {
      if (other.Class !== Class) expect(error).not.toBeInstanceOf(other.Class);
    }
    expect(error).not.toBeInstanceOf(CloudflareNetworkError);
  },
);

test("an error that no entry describes is a CloudflareError, with the call's details", async () => {
  answer(500, 99999, "Something broke");
  const r2 = new R2({ token: "t" });
  const error = await r2.deleteBucket(bucket).catch((e: unknown) => e);
  expect(Object.getPrototypeOf(error)).toBe(CloudflareError.prototype);
  expect((error as CloudflareError).matched).toBeUndefined();
  expect(matchError(error, r2.deleteBucket)).toBeUndefined();
  expect(errorMetadata(error)).toMatchObject({ status: 500, code: "99999" });
});

test("a failed request has the path it was sent to and no status or code", async () => {
  vi.stubGlobal("fetch", async () => {
    throw new TypeError("fetch failed");
  });
  const r2 = new R2({ token: "t" });
  const error = await r2.deleteBucket(bucket).catch((e: unknown) => e);
  expect(error).toBeInstanceOf(CloudflareNetworkError);
  expect((error as CloudflareNetworkError).status).toBeUndefined();
  expect(errorMetadata(error)).toEqual({
    provider: "Cloudflare",
    call: DELETE,
    method: "DELETE",
    path: "/accounts/a/r2/buckets/b",
  });
});

test("a token function is called before each call, and an error that it throws is thrown as it is", async () => {
  const fetch = answer(404, 10006, "The specified bucket does not exist.");
  const tokens = ["first", "second"];
  const thrown = new Error("No token");
  const r2 = new R2({
    token: () => {
      const token = tokens.shift();
      if (!token) throw thrown;
      return token;
    },
  });
  for (const expected of ["first", "second"]) {
    await r2.deleteBucket(bucket).catch(() => {});
    const init = fetch.mock.lastCall![1];
    expect(new Headers(init.headers).get("authorization")).toBe(
      `Bearer ${expected}`,
    );
  }
  await expect(r2.deleteBucket(bucket)).rejects.toBe(thrown);
  expect(errorMetadata(thrown)).toBeUndefined();
  expect(fetch).toHaveBeenCalledTimes(2);
});

test("a call without a token throws a CloudflarePermissionError with the call's path template, before the request", async () => {
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  vi.stubEnv("CLOUDFLARE_API_TOKEN", "");
  const r2 = new R2();
  const error = await r2
    .deleteBucket(bucket)
    .catch((e: unknown) => e)
    .finally(() => vi.unstubAllEnvs());
  expect(error).toBeInstanceOf(CloudflarePermissionError);
  expect((error as Error).message).toBe("No Cloudflare API token");
  expect(errorMetadata(error)).toEqual({
    provider: "Cloudflare",
    call: DELETE,
    method: "DELETE",
    path: "/accounts/{account_id}/r2/buckets/{bucket_name}",
  });
  expect(fetch).not.toHaveBeenCalled();
});

test("a path value that can't be sent throws a CloudflareInvalidInputError with the call's path template, before the request", async () => {
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  const r2 = new R2({ token: "t" });
  for (const bucket_name of ["", undefined]) {
    const error = await r2
      .deleteBucket({ account_id: "a", bucket_name } as never)
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(CloudflareInvalidInputError);
    expect(errorMetadata(error)).toEqual({
      provider: "Cloudflare",
      call: DELETE,
      method: "DELETE",
      path: "/accounts/{account_id}/r2/buckets/{bucket_name}",
    });
  }
  expect(fetch).not.toHaveBeenCalled();
});

test("a request that takes longer than the client's requestTimeout throws a CloudflareTimeoutError with the call's details", async () => {
  vi.stubGlobal(
    "fetch",
    (_: string, init: RequestInit) =>
      new Promise<Response>((_, reject) => {
        init.signal!.addEventListener("abort", () =>
          reject(init.signal!.reason),
        );
      }),
  );
  const r2 = new R2({ token: "t", requestTimeout: 10 });
  const error = await r2.deleteBucket(bucket).catch((e: unknown) => e);
  expect(error).toBeInstanceOf(CloudflareTimeoutError);
  expect((error as CloudflareTimeoutError).requestTimeout).toBe(10);
  expect(errorMetadata(error)?.call).toBe(DELETE);
});

test("a call's requestTimeout overrides the client's", async () => {
  vi.stubGlobal(
    "fetch",
    (_: string, init: RequestInit) =>
      new Promise<Response>((_, reject) => {
        init.signal!.addEventListener("abort", () =>
          reject(init.signal!.reason),
        );
      }),
  );
  const r2 = new R2({ token: "t", requestTimeout: 60_000 });
  const error = await r2
    .deleteBucket(bucket, { requestTimeout: 10 })
    .catch((e: unknown) => e);
  expect(error).toBeInstanceOf(CloudflareTimeoutError);
  expect((error as CloudflareTimeoutError).requestTimeout).toBe(10);
});

test("the token comes from CLOUDFLARE_API_TOKEN by default, and baseUrl replaces Cloudflare's API", async () => {
  vi.stubEnv("CLOUDFLARE_API_TOKEN", "from-env");
  const fetch = answer(404, 10006, "The specified bucket does not exist.");
  try {
    await new R2({ baseUrl: "https://example.com" })
      .getBucket(bucket)
      .catch(() => {});
  } finally {
    vi.unstubAllEnvs();
  }
  const [href, init] = fetch.mock.lastCall!;
  expect(href).toBe("https://example.com/accounts/a/r2/buckets/b");
  expect(new Headers(init.headers).get("authorization")).toBe(
    "Bearer from-env",
  );
  expect(init.body).toBeUndefined();
});

test("calls that fetch rejects with the same error each throw their own, with their own call", async () => {
  const shared = new TypeError("fetch failed");
  vi.stubGlobal("fetch", async () => {
    throw shared;
  });
  const r2 = new R2({ token: "t" });
  const [got, deleted] = await Promise.all([
    r2.getBucket(bucket).catch((e: unknown) => e),
    r2.deleteBucket(bucket).catch((e: unknown) => e),
  ]);
  expect(got).toBeInstanceOf(CloudflareNetworkError);
  expect(deleted).toBeInstanceOf(CloudflareNetworkError);
  expect(got).not.toBe(deleted);
  expect((got as Error).cause).toBe(shared);
  expect((deleted as Error).cause).toBe(shared);
  expect(errorMetadata(got)?.call).toBe(
    "GET /accounts/{account_id}/r2/buckets/{bucket_name}",
  );
  expect(errorMetadata(deleted)?.call).toBe(DELETE);
  expect(errorMetadata(shared)).toBeUndefined();
});

test("calls that get the same answer each throw their own error, which matchError reads as its own call's", async () => {
  answer(404, 10006, "The specified bucket does not exist.");
  const r2 = new R2({ token: "t" });
  const [got, deleted] = await Promise.all([
    r2.getBucket(bucket).catch((e: unknown) => e),
    r2.deleteBucket(bucket).catch((e: unknown) => e),
  ]);
  expect(got).not.toBe(deleted);
  expect(matchError(got, r2.getBucket)?.kind).toBe("not found");
  expect(matchError(got, r2.deleteBucket)).toBeUndefined();
  expect(matchError(deleted, r2.deleteBucket)?.kind).toBe("not found");
  expect(matchError(deleted, r2.getBucket)).toBeUndefined();
});

test("a call that its abortSignal stops throws its own CloudflareCancelledError, with the signal's reason as its cause", async () => {
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  const reason = new Error("stopped");
  const abortSignal = AbortSignal.abort(reason);
  const r2 = new R2({ token: "t" });
  const [deleted, got] = await Promise.all([
    r2.deleteBucket(bucket, { abortSignal }).catch((e: unknown) => e),
    r2.getBucket(bucket, { abortSignal }).catch((e: unknown) => e),
  ]);
  for (const error of [deleted, got]) {
    expect(error).toBeInstanceOf(CloudflareCancelledError);
    expect(error).toBeInstanceOf(CloudflareError);
    expect((error as Error).name).toBe("CloudflareCancelledError");
    expect((error as Error).cause).toBe(reason);
  }
  expect(deleted).not.toBe(got);
  expect(errorMetadata(deleted)).toEqual({
    provider: "Cloudflare",
    call: DELETE,
    method: "DELETE",
    path: "/accounts/{account_id}/r2/buckets/{bucket_name}",
  });
  expect(errorMetadata(reason)).toBeUndefined();
  expect(fetch).not.toHaveBeenCalled();
});

test("a method whose answer is bytes returns them with the headers that it reads, each by its type, and leaves out a header that the answer doesn't have", async () => {
  const GET = "GET /accounts/{account_id}/values/{key}";
  class Values extends CloudflareClient {
    readonly getValue = answerMethod<
      { key: string },
      { body: Uint8Array; expiration?: number; locked?: boolean; tag?: string },
      { kind: "not found"; code: "10009"; status: 404 }
    >(
      this,
      GET,
      [{ kind: "not found", code: "10009", status: 404 }],
      (input) => ({ path: { account_id: "a", key: input.key } }),
      { headers: { expiration: "number", locked: "boolean", tag: "string" } },
    );
  }
  const answers = [
    new Response(new Uint8Array([0, 255]), {
      headers: { expiration: "1796841006", locked: "true" },
    }),
    new Response(
      JSON.stringify({
        success: false,
        errors: [{ code: 10009, message: "get: 'key not found'" }],
      }),
      { status: 404 },
    ),
  ];
  vi.stubGlobal("fetch", async () => answers.shift());
  const values = new Values({ token: "t" });
  expect(await values.getValue({ key: "k" })).toEqual({
    body: new Uint8Array([0, 255]),
    expiration: 1796841006,
    locked: true,
  });
  const error = await values.getValue({ key: "k" }).catch((e) => e);
  expect(error).toBeInstanceOf(CloudflareNotFoundError);
  expect(matchError(error, values.getValue)).toEqual({
    kind: "not found",
    code: "10009",
    status: 404,
  });
});

test("a step can return JSON or stream bytes that resemble an error envelope", async () => {
  const getStep = answerMethod(
    new CloudflareClient({ token: "t" }),
    "GET /step",
    [{ kind: "not found", code: "10410" }],
    () => ({}),
    { headers: {}, jsonResult: true },
  );
  const error = {
    success: false,
    errors: [{ code: 10410, message: "missing" }],
  };
  const bytes = new TextEncoder().encode(JSON.stringify(error));
  const answers = [
    Response.json({ success: true, result: { output: { nested: 1 } } }),
    new Response(bytes, {
      headers: { "content-type": "application/octet-stream; charset=binary" },
    }),
    Response.json(error),
    new Response(bytes, {
      status: 404,
      headers: { "content-type": "application/octet-stream" },
    }),
  ];
  vi.stubGlobal("fetch", async () => answers.shift());
  expect(await getStep({})).toEqual({ output: { nested: 1 } });
  expect(await getStep({})).toEqual({ body: bytes });
  await expect(getStep({})).rejects.toBeInstanceOf(CloudflareNotFoundError);
  await expect(getStep({})).rejects.toBeInstanceOf(CloudflareNotFoundError);
});

test("Workflows preserves the step selector and distinguishes a missing step from a missing instance", async () => {
  const client = new Workflows({ token: "t" });
  const input = {
    account_id: "a",
    workflow_name: "w",
    instance_id: "i",
    name: "fetch report-2",
    type: "step",
    attempt: 3,
  } as const;
  for (const [code, reason] of [
    [10400, "not_found"],
    [10410, "step_not_found"],
  ] as const) {
    const fetch = answer(404, code, "workflows.api.error.instance." + reason);
    const error = await client.getInstanceStep(input).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(CloudflareNotFoundError);
    expect(matchError(error, client.getInstanceStep)).toMatchObject({
      code: String(code),
      kind: "not found",
    });
    const url = new URL(fetch.mock.calls[0]![0]);
    expect(url.pathname).toBe(
      "/client/v4/accounts/a/workflows/w/instances/i/step",
    );
    expect(Object.fromEntries(url.searchParams)).toEqual({
      name: input.name,
      type: input.type,
      attempt: "3",
    });
  }
  type Step = GetInstanceStepOutput;
  expectTypeOf<Extract<Step, { body: unknown }>>().toEqualTypeOf<{
    body: Uint8Array;
  }>();
  expectTypeOf<Exclude<Step, { body: unknown }>["error"]>().toEqualTypeOf<{
    name: string;
    message: string;
  } | null>();
  expectTypeOf<GetInstanceOutput["rollback"]>().toEqualTypeOf<{
    outcome: "complete" | "failed";
    error: { name: string; message: string } | null;
  } | null>();
});

test("Workflows matches status conflicts by known code before the documented 409", async () => {
  const client = new Workflows({ token: "t" });
  const id = { account_id: "a", workflow_name: "w", instance_id: "i" };
  for (const [status, code] of [
    ["resume", 10403],
    ["terminate", 10401],
  ] as const) {
    const message = "workflows.api.error.instance.cannot_" + status;
    answer(409, code, message);
    const error = await client
      .changeInstanceStatus({ ...id, status })
      .catch((e: unknown) => e);
    expect(matchError(error, client.changeInstanceStatus)).toEqual({
      kind: "refused",
      status: 409,
      code: String(code),
      message,
    });
  }

  // The restart refusal has no documented provider code.
  answer(409, 99999, "Unrecognised conflict");
  const error = await client
    .changeInstanceStatus({ ...id, status: "restart" })
    .catch((e: unknown) => e);
  expect(error).toBeInstanceOf(CloudflarePreconditionError);
  expect(errorMetadata(error)).toMatchObject({ code: "99999" });
  expect(matchError(error, client.changeInstanceStatus)).toEqual({
    kind: "refused",
    status: 409,
  });
});

test("Workflows types allow missing trigger metadata and null graph properties", () => {
  type Listed = ListInstancesOutput["result"][number];
  expectTypeOf<{}>().toExtend<Pick<Listed, "trigger" | "trigger_source">>();
  expectTypeOf<GetInstanceOutput["trigger"]>().toEqualTypeOf<
    NonNullable<Listed["trigger"]>
  >();
  type Graph = NonNullable<GetVersionGraphOutput["graph"]>;
  type Node = Graph["workflow"]["nodes"][number];
  type Branch = NonNullable<Node["branches"]>[number];
  expectTypeOf<Branch["condition"]>().toEqualTypeOf<string | null>();
  type Options = NonNullable<Node["options"]>;
  expectTypeOf<Options["allow_failure"]>().toEqualTypeOf<
    boolean | null | undefined
  >();
  expectTypeOf<Node["isolation_key"]>().toEqualTypeOf<
    string | null | undefined
  >();
});

test("a json member is sent as its JSON text in a part, so KV's putValue sends a string's metadata with its quotes", async () => {
  const sent: FormData[] = [];
  vi.stubGlobal("fetch", async (_href: string, init: RequestInit) => {
    sent.push(init.body as FormData);
    return new Response(JSON.stringify({ success: true, result: null }));
  });
  const kv = new KV({ token: "t" });
  const at = { account_id: "a", namespace_id: "n", key_name: "k" };
  await kv.putValue({ ...at, value: new Uint8Array([1]), metadata: "hello" });
  await kv.putValue({ ...at, value: new Uint8Array([1]), metadata: { a: 1 } });
  await kv.putValue({ ...at, value: new Uint8Array([1]) });
  expect(sent.map((form) => form.get("metadata"))).toEqual([
    '"hello"',
    '{"a":1}',
    null,
  ]);
});

// The members that a binding requires depend on its type, so createVersion's
// input requires none of them, and `pok check` type-checks this test.
test("createVersion takes a durable_object_namespace binding and a kv_namespace binding with only their own members", async () => {
  const sent: unknown[] = [];
  vi.stubGlobal("fetch", async (_href: string, init: RequestInit) => {
    sent.push(JSON.parse(init.body as string));
    return new Response(JSON.stringify({ success: true, result: {} }));
  });
  await new Workers({ token: "t" }).createVersion({
    account_id: "a",
    worker_id: "w",
    main_module: "index.mjs",
    bindings: [
      { type: "durable_object_namespace", name: "DO", class_name: "Counter" },
      { type: "kv_namespace", name: "KV", namespace_id: "n" },
    ],
  });
  expect(sent).toEqual([
    {
      main_module: "index.mjs",
      bindings: [
        { type: "durable_object_namespace", name: "DO", class_name: "Counter" },
        { type: "kv_namespace", name: "KV", namespace_id: "n" },
      ],
    },
  ]);
});

test("an application's active_rollout_id is optional in reads, because the GET leaves it out when no rollout is in progress", () => {
  expectTypeOf<GetApplicationOutput["active_rollout_id"]>().toEqualTypeOf<
    string | undefined
  >();
  expectTypeOf<
    ListApplicationsOutput["result"][number]["active_rollout_id"]
  >().toEqualTypeOf<string | undefined>();
});

test("createVersion requires each binding's type and name, and the members of its type", () => {
  type Binding = NonNullable<CreateVersionInput["bindings"]>[number];
  type KvBinding = Extract<Binding, { type: "kv_namespace" }>;
  expectTypeOf<KvBinding>().toEqualTypeOf<{
    type: "kv_namespace";
    name: string;
    namespace_id: string;
  }>();
  expectTypeOf<Extract<Binding, { type: "vectorize" }>>().toEqualTypeOf<{
    type: "vectorize";
    name: string;
    index_name: string;
  }>();
});

test("Vectorize accepts a preset or explicit configuration and always returns the resolved dimensions and metric", () => {
  type Config = CreateIndexInput["config"];
  type Preset = { preset: "@cf/baai/bge-small-en-v1.5" };
  type Explicit = { dimensions: number; metric: "cosine" };
  expectTypeOf<Preset>().toExtend<Config>();
  expectTypeOf<Explicit>().toExtend<Config>();
  expectTypeOf<Preset & Explicit>().toExtend<Config>();
  expectTypeOf<{ dimensions: number }>().not.toExtend<Config>();
  expectTypeOf<{ metric: "cosine" }>().not.toExtend<Config>();
  expectTypeOf<GetIndexOutput["config"]>().toExtend<{
    dimensions: number;
    metric: "cosine" | "euclidean" | "dot-product";
  }>();
});

test("Vectorize queries need an embedding or the ID of a stored vector", () => {
  type Index = { account_id: string; index_name: string };
  expectTypeOf<Index>().not.toExtend<QueryVectorsInput>();
  expectTypeOf<Index & { vector: number[] }>().toExtend<QueryVectorsInput>();
  expectTypeOf<Index & { vectorId: string }>().toExtend<QueryVectorsInput>();
});

test("Vectorize lookups return nullable fields and query matches can omit them", () => {
  type Row = GetVectorsByIdsOutput[number];
  type Match = QueryVectorsOutput["matches"][number];
  expectTypeOf<Row["values"]>().toEqualTypeOf<number[]>();
  expectTypeOf<Row["namespace"]>().toEqualTypeOf<string | null>();
  expectTypeOf<Row["metadata"]>().toEqualTypeOf<Record<
    string,
    unknown
  > | null>();
  expectTypeOf<Match["values"]>().toEqualTypeOf<number[] | undefined>();
  expectTypeOf<Match["namespace"]>().toEqualTypeOf<string | undefined>();
  expectTypeOf<Match["metadata"]>().toEqualTypeOf<
    Record<string, unknown> | undefined
  >();
});

test("the rules that an R2 bucket's lifecycle and lock GETs read can be sent back to their PUTs", () => {
  expectTypeOf<GetBucketLifecycleOutput["rules"]>().toExtend<
    PutBucketLifecycleInput["rules"]
  >();
  expectTypeOf<GetBucketLockOutput["rules"]>().toExtend<
    PutBucketLockInput["rules"]
  >();
});

test("an account token's name can be null in the POST, GET, list and PUT answers, which give null for a name of only whitespace", () => {
  expectTypeOf<UpdateAccountTokenOutput["name"]>().toEqualTypeOf<
    string | null
  >();
  expectTypeOf<CreateAccountTokenOutput["name"]>().toEqualTypeOf<
    string | null
  >();
  expectTypeOf<GetAccountTokenOutput["name"]>().toEqualTypeOf<string | null>();
  expectTypeOf<
    ListAccountTokensOutput["result"][number]["name"]
  >().toEqualTypeOf<string | null>();
});
