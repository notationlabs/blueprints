import { afterEach, expect, test, vi } from "vitest";
import { call, CloudflareError } from "../blueprints/cloudflare/transport.ts";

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
    expect.objectContaining({
      body: "x",
      headers: { Authorization: "Bearer t", "Content-Type": "text/plain" },
    }),
  );
});

test("an HTML error page gives a short message, and the page stays on the error", async () => {
  const page = `<!DOCTYPE html>\n<html><head><title>api.cloudflare.com | 502: Bad gateway</title><style>${"x".repeat(5000)}</style></head><body><h1>Bad gateway</h1></body></html>`;
  vi.stubGlobal("fetch", async () => new Response(page, { status: 502 }));
  const error = await call("GET /", {}, { token: "t" }).catch((e) => e);
  expect(error).toBeInstanceOf(CloudflareError);
  expect(error.message).toBe("HTTP 502: api.cloudflare.com | 502: Bad gateway");
  expect(error.body).toBe(page);
});

test("an HTML error page without a title gives its text, cut to 200 characters", async () => {
  const page = `<html><body><p>${"word ".repeat(100)}</p></body></html>`;
  vi.stubGlobal("fetch", async () => new Response(page, { status: 503 }));
  const error = await call("GET /", {}, { token: "t" }).catch((e) => e);
  expect(error.message).toBe(`HTTP 503: ${"word ".repeat(40).trimEnd()}…`);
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
