import { afterEach, expect, expectTypeOf, test, vi } from "vitest";
import { errorMetadata, matchError } from "@notation/blueprints-core";
import { R2 } from "../../blueprints/cloudflare/r2.ts";
import {
  CloudflareError,
  CloudflareNetworkError,
} from "../../blueprints/cloudflare/transport.ts";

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

  expect(error).toBeInstanceOf(CloudflareError);
  expect((error as Error).message).toBe("The specified bucket does not exist.");
  expect(Object.keys(error as object)).toEqual([
    ...Object.keys(new CloudflareError(DELETE, "/", 404, null)),
    "matched",
    "metadata",
  ]);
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

test("an error that no entry describes has the call's details and no entry", async () => {
  answer(500, 99999, "Something broke");
  const r2 = new R2({ token: "t" });
  const error = await r2.deleteBucket(bucket).catch((e: unknown) => e);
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
  expect(matchError(error, r2.deleteBucket)).toBeUndefined();
  expect(errorMetadata(error)).toEqual({
    provider: "Cloudflare",
    service: "r2",
    call: DELETE,
    method: "DELETE",
    path: "/accounts/a/r2/buckets/b",
  });
});

test("a token function is called before each call, and an error that it throws is wrapped in a CloudflareNetworkError with the call's path", async () => {
  const fetch = answer(404, 10006, "The specified bucket does not exist.");
  const tokens = ["first", "second"];
  const r2 = new R2({
    token: () => {
      const token = tokens.shift();
      if (!token) throw new Error("No token");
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
  const error = await r2.deleteBucket(bucket).catch((e: unknown) => e);
  expect(error).toBeInstanceOf(CloudflareNetworkError);
  expect((error as Error).message).toBe(`${DELETE} wasn't sent: No token`);
  expect(((error as Error).cause as Error).message).toBe("No token");
  expect(errorMetadata(error)).toEqual({
    provider: "Cloudflare",
    service: "r2",
    call: DELETE,
    method: "DELETE",
    path: "/accounts/{account_id}/r2/buckets/{bucket_name}",
  });
  expect(fetch).toHaveBeenCalledTimes(2);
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

test("calls that throw the same error each throw their own, with their own call", async () => {
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  const shared = new Error("No token");
  const r2 = new R2({
    token: () => {
      throw shared;
    },
  });
  const [got, deleted] = await Promise.all([
    r2.getBucket(bucket).catch((e: unknown) => e),
    r2.deleteBucket(bucket).catch((e: unknown) => e),
  ]);
  expect(got).not.toBe(deleted);
  expect((got as Error).cause).toBe(shared);
  expect((deleted as Error).cause).toBe(shared);
  expect(errorMetadata(got)?.call).toBe(
    "GET /accounts/{account_id}/r2/buckets/{bucket_name}",
  );
  expect(errorMetadata(deleted)?.call).toBe(DELETE);
  expect(errorMetadata(shared)).toBeUndefined();
  expect(fetch).not.toHaveBeenCalled();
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
