import { afterEach, expect, expectTypeOf, test, vi } from "vitest";
import { errorMetadata, matchError } from "@notation/blueprints-core";
import { R2 } from "../../blueprints/cloudflare/r2.ts";
import {
  CloudflareAlreadyExistsError,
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

test("an error that a call's blueprint lists is thrown with its entry and the call's details", async () => {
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
  expect(matchError(error)).toEqual(entry);
  expect(matchError(error, r2.deleteBucket)).toEqual(entry);
  expect(matchError(error, [r2.getBucket, r2.deleteBucket])).toEqual(entry);
  expect(matchError(error, r2.getBucket)).toBeUndefined();
  // Another client's method has the same call.
  expect(matchError(error, new R2().deleteBucket)).toEqual(entry);
  const metadata = {
    provider: "Cloudflare",
    service: "r2",
    call: DELETE,
    method: "DELETE",
    path: "/accounts/a/r2/buckets/b",
    status: 404,
    code: "10006",
  };
  expect(errorMetadata(error)).toEqual(metadata);
  expect((error as CloudflareError).matched).toEqual(entry);
  expect((error as CloudflareError).metadata).toEqual(metadata);
});

test("matchError narrows to the errors of the client's method", () => {
  const r2 = new R2();
  const known = (error: unknown) => matchError(error, r2.deleteBucket);
  expectTypeOf<NonNullable<ReturnType<typeof known>>["code"]>().toEqualTypeOf<
    "10006" | "10008" | "10000" | "9106" | "10040"
  >();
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

test("an error that no entry describes is a CloudflareError, with the call's details and no entry", async () => {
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
  expect(matchError(error, r2.deleteBucket)).toBeUndefined();
  expect(errorMetadata(error)).toEqual({
    provider: "Cloudflare",
    service: "r2",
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
  expect(matchError(error, r2.deleteBucket)).toBeUndefined();
  expect(errorMetadata(error)).toEqual({
    provider: "Cloudflare",
    service: "r2",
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
    expect(matchError(error, r2.deleteBucket)).toBeUndefined();
    expect(errorMetadata(error)).toEqual({
      provider: "Cloudflare",
      service: "r2",
      call: DELETE,
      method: "DELETE",
      path: "/accounts/{account_id}/r2/buckets/{bucket_name}",
    });
  }
  expect(fetch).not.toHaveBeenCalled();
});

test("a request that takes longer than the client's timeoutMs throws a CloudflareTimeoutError with the call's details", async () => {
  vi.stubGlobal(
    "fetch",
    (_: string, init: RequestInit) =>
      new Promise<Response>((_, reject) => {
        init.signal!.addEventListener("abort", () =>
          reject(init.signal!.reason),
        );
      }),
  );
  const r2 = new R2({ token: "t", timeoutMs: 10 });
  const error = await r2.deleteBucket(bucket).catch((e: unknown) => e);
  expect(error).toBeInstanceOf(CloudflareTimeoutError);
  expect(errorMetadata(error)?.call).toBe(DELETE);
  expect(matchError(error, r2.deleteBucket)).toBeUndefined();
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
  expect(matchError(got, r2.deleteBucket)).toBeUndefined();
  expect(errorMetadata(shared)).toBeUndefined();
});

test("the reason of the signal that stops a call is thrown as it is", async () => {
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  const reason = new Error("stopped");
  const signal = AbortSignal.abort(reason);
  const r2 = new R2({ token: "t" });
  await expect(r2.deleteBucket(bucket, { signal })).rejects.toBe(reason);
  await expect(r2.getBucket(bucket, { signal })).rejects.toBe(reason);
  expect(matchError(reason)).toBeUndefined();
  expect(errorMetadata(reason)).toBeUndefined();
  expect(fetch).not.toHaveBeenCalled();
});
