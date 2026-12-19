import { afterEach, expect, test, vi } from "vitest";
import { errorMetadata } from "@notation/blueprints-core";
import { R2 } from "../blueprints/cloudflare/r2.ts";
import {
  call,
  CloudflareCancelledError,
  CloudflareError,
  CloudflareInvalidInputError,
  CloudflareNetworkError,
  CloudflareNotFoundError,
  CloudflarePermissionError,
  CloudflareTimeoutError,
  CloudflareUnavailableError,
  exchange,
} from "../blueprints/cloudflare/transport.ts";
import { SecretsStore } from "../blueprints/cloudflare/secrets-store.ts";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

test("an error answer whose body is null throws a CloudflareError", async () => {
  vi.stubGlobal("fetch", async () => new Response("null", { status: 500 }));
  const error = await call("GET /", {}, { token: "t" }).catch((e) => e);
  expect(error).toBeInstanceOf(CloudflareError);
  expect(error.message).toBe("HTTP 500");
});

test("a 429 with retry-after 0 waits 0 seconds", async () => {
  const timeout = vi.spyOn(globalThis, "setTimeout");
  const answers = [
    new Response("", { status: 429, headers: { "retry-after": "0" } }),
    new Response('{"success":true,"result":1}'),
  ];
  vi.stubGlobal("fetch", async () => answers.shift());
  expect(await call("GET /", {}, { token: "t" })).toEqual({
    success: true,
    result: 1,
  });
  expect(timeout).toHaveBeenCalledWith(expect.any(Function), 0);
});

test("a raw body is sent as it is, with the Content-Type of its header", async () => {
  const fetch = vi.fn(async () => new Response('{"success":true}'));
  vi.stubGlobal("fetch", fetch);
  await call(
    "PUT /",
    { header: { "Content-Type": "text/plain" }, raw: "x" },
    { token: "t" },
  );
  expect(fetch).toHaveBeenCalledWith(
    "https://api.cloudflare.com/client/v4/",
    expect.objectContaining({ body: "x" }),
  );
  const [, init] = fetch.mock.calls[0]! as unknown as [string, RequestInit];
  expect(Object.fromEntries(init.headers as Headers)).toEqual({
    authorization: "Bearer t",
    "content-type": "text/plain",
  });
});

test("an NDJSON request writes each entry on its own line and leaves JSON arrays intact", async () => {
  const bodies: BodyInit[] = [];
  vi.stubGlobal("fetch", async (_url: string, init: RequestInit) => {
    bodies.push(init.body!);
    return new Response('{"success":true}');
  });
  const body = [
    { id: "a\nb", values: [1, 2] },
    { id: "c", values: [3, 4] },
  ];
  const header = { "content-type": "application/x-ndjson; charset=utf-8" };
  await call("POST /", { header, body }, { token: "t" });
  await call("POST /", { header, body: [] }, { token: "t" });
  await call("POST /", { body }, { token: "t" });
  expect(bodies).toEqual([
    '{"id":"a\\nb","values":[1,2]}\n{"id":"c","values":[3,4]}\n',
    "",
    JSON.stringify(body),
  ]);
});

test("a caller's header replaces the default header whose name differs only in case", async () => {
  const fetch = vi.fn(async () => new Response('{"success":true}'));
  vi.stubGlobal("fetch", fetch);
  await call(
    "PUT /",
    {
      header: { "content-type": "application/merge-patch+json" },
      body: { a: 1 },
    },
    { token: "t" },
  );
  const [, init] = fetch.mock.calls[0]! as unknown as [string, RequestInit];
  expect([...(init.headers as Headers)]).toEqual([
    ["authorization", "Bearer t"],
    ["content-type", "application/merge-patch+json"],
  ]);
});

test.each(["", ".", ".."])(
  "a path value of %j throws before the request",
  async (value) => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    const name = "GET /accounts/{account_id}/r2/buckets/{bucket_name}";
    const error = await call(
      name,
      { path: { account_id: "a", bucket_name: value } },
      { token: "t" },
    ).catch((e) => e);
    expect(error).toBeInstanceOf(CloudflareInvalidInputError);
    expect(error.path).toBe("/accounts/{account_id}/r2/buckets/{bucket_name}");
    expect(error.message).toBe(
      `${name} can't send ${JSON.stringify(value)} as bucket_name. A path value can't be empty, "." or "..".`,
    );
    expect(fetch).not.toHaveBeenCalled();
  },
);

test("a missing path value, or a name that isn't a REST call, throws a CloudflareInvalidInputError before the request", async () => {
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  const missing = await call("GET /zones/{zone_id}", {}, { token: "t" }).catch(
    (e) => e,
  );
  expect(missing).toBeInstanceOf(CloudflareInvalidInputError);
  expect(missing.message).toBe("GET /zones/{zone_id} needs zone_id");
  expect(missing.path).toBe("/zones/{zone_id}");
  const name = await call("zones", {}, { token: "t" }).catch((e) => e);
  expect(name).toBeInstanceOf(CloudflareInvalidInputError);
  expect(name.message).toBe("Not a REST call: zones");
  expect(fetch).not.toHaveBeenCalled();
});

test("a path value that has dots and other text is sent", async () => {
  const fetch = vi.fn(async () => new Response('{"success":true}'));
  vi.stubGlobal("fetch", fetch);
  await call("GET /zones/{name}", { path: { name: "../a.b" } }, { token: "t" });
  expect(fetch).toHaveBeenCalledWith(
    "https://api.cloudflare.com/client/v4/zones/..%2Fa.b",
    expect.anything(),
  );
});

test("a list in the query repeats its parameter for each entry, and an empty list sends nothing", async () => {
  const fetch = vi.fn(async () => new Response('{"success":true}'));
  vi.stubGlobal("fetch", fetch);
  await call(
    "GET /s",
    {
      query: { scopes: ["ai_gateway", "a,b/c"], search: "a b&c", none: [] },
    },
    { token: "t" },
  );
  expect(fetch.mock.calls.map((c) => (c as unknown[])[0])).toEqual([
    "https://api.cloudflare.com/client/v4/s?scopes=ai_gateway&scopes=a%2Cb%2Fc&search=a%20b%26c",
  ]);
});

test("each member of an object in the query is sent as a parameter of its own, and an omitted one isn't sent", async () => {
  const fetch = vi.fn(async () => new Response('{"success":true}'));
  vi.stubGlobal("fetch", fetch);
  await call(
    "GET /s",
    { query: { name: { exact: "a&b", contains: undefined }, none: {} } },
    { token: "t" },
  );
  expect(fetch.mock.calls.map((c) => (c as unknown[])[0])).toEqual([
    "https://api.cloudflare.com/client/v4/s?name.exact=a%26b",
  ]);
});

test("a list that commaSeparated names is sent as one comma-separated value, and an empty one sends nothing", async () => {
  const fetch = vi.fn(async () => new Response('{"success":true}'));
  vi.stubGlobal("fetch", fetch);
  const commaSeparated = ["scopes", "none", "page"];
  await call(
    "GET /s",
    {
      query: { scopes: ["ai_gateway", "workers"], search: "a b&c", none: [] },
      commaSeparated,
    },
    { token: "t" },
  );
  await call(
    "GET /s",
    { query: { scopes: ["a/b"], page: 2, ids: [1, 2] }, commaSeparated },
    { token: "t" },
  );
  expect(fetch.mock.calls.map((c) => (c as unknown[])[0])).toEqual([
    "https://api.cloudflare.com/client/v4/s?scopes=ai_gateway,workers&search=a%20b%26c",
    "https://api.cloudflare.com/client/v4/s?scopes=a%2Fb&page=2&ids=1&ids=2",
  ]);
});

test("an entry with a comma of a comma-separated list throws a CloudflareInvalidInputError before the request", async () => {
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  const error = await call(
    "GET /s/{id}",
    {
      path: { id: "1" },
      query: { scopes: ["a", "b,c"] },
      commaSeparated: ["scopes"],
    },
    { token: "t" },
  ).catch((e) => e);
  expect(error).toBeInstanceOf(CloudflareInvalidInputError);
  expect(error.call).toBe("GET /s/{id}");
  expect(error.path).toBe("/s/{id}");
  expect(error.message).toBe(
    "GET /s/{id} can't send a scopes item with a comma, because the list is sent as one comma-separated value.",
  );
  expect(fetch).not.toHaveBeenCalled();
});

test("an error entry with its message in `error` gives its code and message", async () => {
  const errors = [{ code: 1010, error: "auth.forbidden" }];
  vi.stubGlobal("fetch", async () =>
    Response.json({ success: false, errors }, { status: 403 }),
  );
  const error = await call("GET /", {}, { token: "t" }).catch((e) => e);
  expect(error.code).toBe("1010");
  expect(error.message).toBe("auth.forbidden");
});

test("an HTML error page or a long text gives the status as the message, and the answer stays on the error", async () => {
  const page = `<!DOCTYPE html>\n<html><head><title>502: Bad gateway</title></head></html>`;
  vi.stubGlobal("fetch", async () => new Response(page, { status: 502 }));
  const error = await call("GET /", {}, { token: "t" }).catch((e) => e);
  expect(error).toBeInstanceOf(CloudflareError);
  expect(error.message).toBe("HTTP 502");
  expect(error.body).toBe(page);

  const text = "word ".repeat(100);
  vi.stubGlobal("fetch", async () => new Response(text, { status: 503 }));
  const long = await call("GET /", {}, { token: "t" }).catch((e) => e);
  expect(long.message).toBe("HTTP 503");
});

test("a short text error answer is the message", async () => {
  vi.stubGlobal(
    "fetch",
    async () =>
      new Response("BadRequest: invalid jurisdiction", { status: 400 }),
  );
  const error = await call("GET /", {}, { token: "t" }).catch((e) => e);
  expect(error.message).toBe("BadRequest: invalid jurisdiction");
  expect(error.body).toBe("BadRequest: invalid jurisdiction");
});

// A fetch that never answers. It rejects with the signal's reason when its
// signal aborts, as fetch does.
const hang = vi.fn(
  (_: string, init: RequestInit) =>
    new Promise<Response>((_, reject) => {
      init.signal!.addEventListener("abort", () => reject(init.signal!.reason));
    }),
);

test("an error keeps the call's name and the path that the request was sent to", async () => {
  vi.stubGlobal(
    "fetch",
    async () =>
      new Response(
        '{"success":false,"errors":[{"code":10006,"message":"x"}]}',
        { status: 404 },
      ),
  );
  const name = "GET /accounts/{account_id}/r2/buckets/{bucket_name}";
  const request = {
    path: { account_id: "a1", bucket_name: "my bucket" },
    query: { cursor: "c" },
  };
  const error = await call(name, request, { token: "t" }).catch((e) => e);
  expect(error).toBeInstanceOf(CloudflareError);
  expect(error.call).toBe(name);
  expect(error.path).toBe("/accounts/a1/r2/buckets/my%20bucket");

  vi.stubGlobal("fetch", async () => {
    throw new TypeError("fetch failed");
  });
  const failed = await call(name, request, { token: "t" }).catch((e) => e);
  expect(failed).toBeInstanceOf(CloudflareNetworkError);
  expect(failed.call).toBe(name);
  expect(failed.path).toBe("/accounts/a1/r2/buckets/my%20bucket");
  expect(failed.message).toBe(
    "GET /accounts/a1/r2/buckets/my%20bucket failed before Cloudflare answered: fetch failed",
  );

  vi.stubGlobal("fetch", hang);
  const late = await call(name, request, {
    token: "t",
    requestTimeout: 10,
  }).catch((e) => e);
  expect(late).toBeInstanceOf(CloudflareTimeoutError);
  expect(late.path).toBe("/accounts/a1/r2/buckets/my%20bucket");
  expect(late.message).toBe(
    "GET /accounts/a1/r2/buckets/my%20bucket had no answer after 10 ms",
  );
});

test("a request that fails on the network throws a CloudflareNetworkError with fetch's error as its cause", async () => {
  const cause = new TypeError("fetch failed");
  vi.stubGlobal("fetch", async () => {
    throw cause;
  });
  const error = await call("POST /x", {}, { token: "t" }).catch((e) => e);
  expect(error).toBeInstanceOf(CloudflareNetworkError);
  expect(error).not.toBeInstanceOf(CloudflareTimeoutError);
  expect(error).toBeInstanceOf(CloudflareError);
  expect(error.status).toBeUndefined();
  expect(error.call).toBe("POST /x");
  expect(error.cause).toBe(cause);
  expect(error.message).toBe(
    "POST /x failed before Cloudflare answered: fetch failed",
  );
});

test("an answer whose body fails while it is read throws a CloudflareNetworkError", async () => {
  const cause = new Error("connection reset");
  const body = new ReadableStream({
    start(controller) {
      controller.error(cause);
    },
  });
  vi.stubGlobal("fetch", async () => new Response(body));
  const error = await call("GET /", {}, { token: "t" }).catch((e) => e);
  expect(error).toBeInstanceOf(CloudflareNetworkError);
  expect(error.cause).toBe(cause);
});

test("a request that takes longer than requestTimeout throws a CloudflareTimeoutError", async () => {
  vi.stubGlobal("fetch", hang);
  const error = await call(
    "GET /",
    {},
    { token: "t", requestTimeout: 10 },
  ).catch((e) => e);
  expect(error).toBeInstanceOf(CloudflareTimeoutError);
  expect(error).toBeInstanceOf(CloudflareNetworkError);
  expect(error.requestTimeout).toBe(10);
  expect(error.message).toBe("GET / had no answer after 10 ms");
});

test("a request has 120 seconds by default", async () => {
  const timeout = vi.spyOn(AbortSignal, "timeout");
  vi.stubGlobal("fetch", async () => new Response('{"success":true}'));
  await call("GET /", {}, { token: "t" });
  expect(timeout).toHaveBeenCalledWith(120_000);
});

test("the timeout applies to each try, so a wait after a 429 isn't counted", async () => {
  const answers = [
    new Response("", { status: 429, headers: { "retry-after": "0.05" } }),
    new Response('{"success":true,"result":1}'),
  ];
  vi.stubGlobal("fetch", async (_: string, init: RequestInit) => {
    init.signal!.throwIfAborted();
    return answers.shift();
  });
  expect(await call("GET /", {}, { token: "t", requestTimeout: 30 })).toEqual({
    success: true,
    result: 1,
  });
});

// Awaits a call that its signal stops, and checks that it throws a
// CloudflareCancelledError with the signal's reason as its cause.
async function expectCancelled(promise: Promise<unknown>, reason: Error) {
  const error = (await promise.catch((e) => e)) as CloudflareCancelledError;
  expect(error).toBeInstanceOf(CloudflareCancelledError);
  expect(error).toBeInstanceOf(CloudflareError);
  expect(error.cause).toBe(reason);
  return error;
}

test("a signal that aborts during the request throws a CloudflareCancelledError with the signal's reason as its cause", async () => {
  vi.stubGlobal("fetch", hang);
  const controller = new AbortController();
  const reason = new Error("stopped");
  const promise = call(
    "GET /",
    {},
    { token: "t", abortSignal: controller.signal },
  );
  controller.abort(reason);
  const error = await expectCancelled(promise, reason);
  expect(error.message).toBe("GET / was cancelled");
  expect(error.metadata).toEqual({
    provider: "Cloudflare",
    call: "GET /",
    method: "GET",
    path: "/",
  });
});

test("a signal that aborts during the wait after a 429 stops the wait", async () => {
  const fetch = vi.fn(
    async () =>
      new Response("", { status: 429, headers: { "retry-after": "60" } }),
  );
  vi.stubGlobal("fetch", fetch);
  const controller = new AbortController();
  const reason = new Error("stopped");
  const promise = call(
    "GET /",
    {},
    { token: "t", abortSignal: controller.signal },
  );
  await vi.waitFor(() => expect(fetch).toHaveBeenCalledTimes(1));
  controller.abort(reason);
  await expectCancelled(promise, reason);
  expect(fetch).toHaveBeenCalledTimes(1);
});

test("a signal that has already aborted throws before the request, with the call's path template", async () => {
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  const reason = new Error("stopped");
  const error = await expectCancelled(
    call(
      "GET /buckets/{name}",
      { path: { name: "b" } },
      { token: "t", abortSignal: AbortSignal.abort(reason) },
    ),
    reason,
  );
  expect(error.path).toBe("/buckets/{name}");
  expect(fetch).not.toHaveBeenCalled();
});

test("the last 429 throws a CloudflareError with Cloudflare's answer", async () => {
  const envelope = {
    success: false,
    errors: [
      {
        code: 971,
        message: "Please wait and consider throttling your request speed",
      },
    ],
    messages: [],
    result: null,
  };
  vi.stubGlobal(
    "fetch",
    async () =>
      new Response(JSON.stringify(envelope), {
        status: 429,
        headers: { "retry-after": "0" },
      }),
  );
  const error = await call("GET /", {}, { token: "t" }).catch((e) => e);
  expect(error).toBeInstanceOf(CloudflareError);
  expect(error.status).toBe(429);
  expect(error.body).toEqual(envelope);
});

test("a client method passes its token and abortSignal to the transport", async () => {
  vi.stubGlobal("fetch", hang);
  const controller = new AbortController();
  const reason = new Error("stopped");
  const promise = new R2({ token: "t" }).getBucket(
    { account_id: "a", bucket_name: "b" },
    { abortSignal: controller.signal },
  );
  controller.abort(reason);
  await expectCancelled(promise, reason);
  const [href, init] = hang.mock.lastCall!;
  expect(href).toBe(
    "https://api.cloudflare.com/client/v4/accounts/a/r2/buckets/b",
  );
  expect(new Headers(init.headers).get("authorization")).toBe("Bearer t");
});

test("an empty or unset token in the environment is a missing token", async () => {
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  vi.stubEnv("CLOUDFLARE_API_TOKEN", "");
  try {
    for (const token of ["", undefined]) {
      vi.stubEnv("CLOUDFLARE_API_TOKEN", token);
      const error = await call("GET /x").catch((e) => e);
      expect(error).toBeInstanceOf(CloudflarePermissionError);
      expect(error.message).toBe("No Cloudflare API token");
      expect(error.path).toBe("/x");
      expect(error.status).toBeUndefined();
    }
  } finally {
    vi.unstubAllEnvs();
  }
  expect(fetch).not.toHaveBeenCalled();
});

test("an empty token from the options sends no Authorization header", async () => {
  const fetch = vi.fn(async () => new Response('{"success":true,"result":[]}'));
  vi.stubGlobal("fetch", fetch);
  vi.stubEnv("CLOUDFLARE_API_TOKEN", "");
  try {
    await call("GET /", {}, { token: "" });
    await new R2({ token: () => "" }).listBuckets({ account_id: "a" });
  } finally {
    vi.unstubAllEnvs();
  }
  expect(fetch).toHaveBeenCalledTimes(2);
  for (const [, init] of fetch.mock.calls as unknown as [
    string,
    RequestInit,
  ][]) {
    expect(new Headers(init.headers).has("authorization")).toBe(false);
  }
});

const notFound = {
  kind: "not found",
  code: "10006",
  status: 404,
  message: "No bucket",
} as const;

test("an answer that matches an entry of the call's errors throws the class of its kind", async () => {
  vi.stubGlobal(
    "fetch",
    async () =>
      new Response(
        '{"success":false,"errors":[{"code":10006,"message":"No bucket"}]}',
        { status: 404 },
      ),
  );
  const error = await call(
    "GET /",
    {},
    { token: "t", errors: [notFound] },
  ).catch((e) => e);
  expect(error).toBeInstanceOf(CloudflareNotFoundError);
});

test("a 503 to listing Secrets Store stores throws a CloudflareUnavailableError, whatever its code", async () => {
  vi.stubGlobal(
    "fetch",
    async () =>
      new Response(
        '{"success":false,"errors":[{"code":10000,"message":"Unavailable"}]}',
        { status: 503 },
      ),
  );
  const error = await new SecretsStore({ token: "t" })
    .listStores({ account_id: "a" })
    .catch((e) => e);
  expect(error).toBeInstanceOf(CloudflareUnavailableError);
  expect(error.code).toBe("10000");
});

test("an answer that matches an entry of kind unknown, or none, throws a CloudflareError itself", async () => {
  vi.stubGlobal(
    "fetch",
    async () =>
      new Response('{"success":false,"errors":[{"code":1,"message":"Odd"}]}', {
        status: 500,
      }),
  );
  const entry = { kind: "unknown", code: "1" } as const;
  for (const errors of [[entry], [notFound], undefined]) {
    const error = await call("GET /", {}, { token: "t", errors }).catch(
      (e) => e,
    );
    expect(Object.getPrototypeOf(error)).toBe(CloudflareError.prototype);
    expect(error.name).toBe("CloudflareError");
  }
});

test("an error of a call has the call's metadata", async () => {
  vi.stubGlobal(
    "fetch",
    async () =>
      new Response(
        '{"success":false,"errors":[{"code":10006,"message":"No bucket"}]}',
        { status: 404 },
      ),
  );
  const name = "GET /accounts/{account_id}/r2/buckets/{bucket_name}";
  const error = await call(
    name,
    { path: { account_id: "a", bucket_name: "b" } },
    { token: "t", errors: [notFound] },
  ).catch((e) => e);
  const metadata = {
    provider: "Cloudflare",
    call: name,
    method: "GET",
    path: "/accounts/a/r2/buckets/b",
    status: 404,
    code: "10006",
  };
  expect(error.metadata).toEqual(metadata);
  expect(errorMetadata(error)).toEqual(metadata);
});

test("parts are sent as a multipart body, made again for each try, with a binary as a file, an object as JSON and other values as text", async () => {
  const bodies: FormData[] = [];
  const answers = [
    new Response("", { status: 429, headers: { "retry-after": "0" } }),
    new Response('{"success":true,"result":null}'),
  ];
  const fetch = vi.fn(async (_href: string, init: RequestInit) => {
    bodies.push(init.body as FormData);
    return answers.shift()!;
  });
  vi.stubGlobal("fetch", fetch);
  const part = {
    value: new Uint8Array([0, 255]),
    file: new File(["x"], "a.txt", { type: "text/plain" }),
    metadata: { a: [1] },
    text: "plain",
    count: 2,
    skipped: undefined,
  };
  await call("PUT /", { part }, { token: "t" });
  expect(bodies).toHaveLength(2);
  expect(bodies[0]).not.toBe(bodies[1]);
  for (const form of bodies) {
    expect([...form.keys()]).toEqual([
      "value",
      "file",
      "metadata",
      "text",
      "count",
    ]);
    const value = form.get("value") as File;
    expect(new Uint8Array(await value.arrayBuffer())).toEqual(part.value);
    expect((form.get("file") as File).name).toBe("a.txt");
    expect(form.get("metadata")).toBe('{"a":[1]}');
    expect(form.get("text")).toBe("plain");
    expect(form.get("count")).toBe("2");
  }
  const [, init] = fetch.mock.calls[0]!;
  expect((init.headers as Headers).get("content-type")).toBeNull();
});

test("raw bytes are sent as application/octet-stream unless the call sends its own Content-Type", async () => {
  const fetch = vi.fn(
    async (_href: string, _init: RequestInit) =>
      new Response('{"success":true}'),
  );
  vi.stubGlobal("fetch", fetch);
  const bytes = new Uint8Array([1, 2]);
  await call("PUT /", { raw: bytes }, { token: "t" });
  await call(
    "PUT /",
    { raw: bytes, header: { "Content-Type": "image/png" } },
    { token: "t" },
  );
  const types = fetch.mock.calls.map(([, init]) =>
    (init.headers as Headers).get("content-type"),
  );
  expect(types).toEqual(["application/octet-stream", "image/png"]);
  expect(fetch.mock.calls[0]![1].body).toBe(bytes);
});

test("bytes in a JSON body are sent as base64", async () => {
  const fetch = vi.fn(
    async (_href: string, _init: RequestInit) =>
      new Response('{"success":true}'),
  );
  vi.stubGlobal("fetch", fetch);
  await call(
    "PUT /",
    { body: [{ key: "a", value: new Uint8Array([0, 255, 1]) }] },
    { token: "t" },
  );
  expect(fetch.mock.calls[0]![1].body).toBe('[{"key":"a","value":"AP8B"}]');
});

test("exchange with answer bytes returns a 2xx answer's bytes and headers without reading them, and reads a failed answer as JSON", async () => {
  const answers = [
    new Response('{"success":false}', { headers: { expiration: "10" } }),
    new Response(
      JSON.stringify({
        success: false,
        errors: [{ code: 10009, message: "get: 'key not found'" }],
      }),
      { status: 404 },
    ),
  ];
  vi.stubGlobal("fetch", async () => answers.shift());
  const answer = await exchange("GET /", {}, { token: "t", answer: "bytes" });
  expect(answer.status).toBe(200);
  expect(answer.headers.get("expiration")).toBe("10");
  expect(new TextDecoder().decode(answer.bytes)).toBe('{"success":false}');
  const error = await exchange(
    "GET /",
    {},
    {
      token: "t",
      answer: "bytes",
      errors: [{ kind: "not found", code: "10009", status: 404 }],
    },
  ).catch((e) => e);
  expect(error).toBeInstanceOf(CloudflareNotFoundError);
  expect(error.code).toBe("10009");
  expect(error.message).toBe("get: 'key not found'");
});
