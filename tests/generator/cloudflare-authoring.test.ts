import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { expect, test, vi } from "vitest";
import { cloudflareScope } from "../../cli/lib/providers/cloudflare.ts";
import { cloudflareAccess } from "../../cli/lib/reports/cloudflare.ts";
import { scaffoldCloudflare } from "../../cli/lib/writers/service.ts";
import { readService } from "../../cli/lib/files/services.ts";
import { CloudflareError } from "../../blueprints/cloudflare/transport.ts";

const account = "/accounts/{account_id}";
const database = account + "/d1/database";
const paths = {
  [database]: { get: {}, post: {}, parameters: [] },
  [database + "/{id}"]: { delete: {} },
  [account + "/example"]: { get: {} },
  ["/zones/{zone_id}/example"]: { get: {} },
};

test("Cloudflare services share the provider package and can't take another service's operations", async () => {
  const cwd = process.cwd();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "cf-service-"));
  try {
    process.chdir(dir);
    const id = "cloudflare/d1";
    const { model, operations } = cloudflareScope(id, paths, []);
    expect(operations).toEqual([
      "GET " + database,
      "POST " + database,
      "DELETE " + database + "/{id}",
    ]);
    await scaffoldCloudflare(id, model);
    expect(readService(id)).toEqual({ model, excluded: [] });
    expect(fs.readdirSync(".").sort()).toEqual(["services", "tests"]);
    expect(fs.readFileSync("tests/cloudflare/d1/helpers.ts", "utf8")).toContain(
      "../helpers.ts",
    );
    await expect(scaffoldCloudflare(id, model)).rejects.toThrow(
      /already exists/,
    );
    expect(() =>
      cloudflareScope("cloudflare/other", paths, [database]),
    ).toThrow(/belongs to cloudflare\/d1/);
    await expect(
      scaffoldCloudflare("cloudflare/../bad", model),
    ).rejects.toThrow();
  } finally {
    process.chdir(cwd);
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("ambiguous, missing and overlapping routes require a specific scope", () => {
  const id = "cloudflare/example";
  expect(() => cloudflareScope(id, paths, [])).toThrow(/Specify OpenAPI/);
  expect(() => cloudflareScope(id, paths, ["/unknown"])).toThrow(/Unknown/);
  expect(() => cloudflareScope(id, paths, [database, database + "/"])).toThrow(
    /Overlapping/,
  );
  expect(() => cloudflareScope(id, paths, [account + "/ex"])).toThrow(
    /Unknown/,
  );
  expect(cloudflareScope(id, paths, [account + "/example"]).operations).toEqual(
    ["GET " + account + "/example"],
  );
});

test("inferred paths exclude similarly named services", () => {
  const ai = account + "/ai";
  const scope = cloudflareScope(
    "cloudflare/ai",
    {
      [ai + "/run"]: { post: {} },
      [ai + "-gateway/logs"]: { get: {} },
    },
    [],
  );
  expect(scope.model.paths).toEqual([ai + "/"]);
  expect(scope.operations).toEqual(["POST " + ai + "/run"]);
});

test("exact roots and their descendants are distinct from longer sibling names", () => {
  const root = "/zones/{zone_id}/subscription";
  const routes = {
    [root]: { get: {} },
    [root + "/plan"]: { put: {} },
    [root + "s"]: { post: {} },
  };
  for (const prefixes of [[], [root]]) {
    expect(
      cloudflareScope("cloudflare/subscription", routes, prefixes).operations,
    ).toEqual(["GET " + root, "PUT " + root + "/plan"]);
  }
  expect(
    cloudflareScope("cloudflare/example", routes, [root + "/"]).operations,
  ).toEqual(["PUT " + root + "/plan"]);
  expect(
    cloudflareScope("cloudflare/example", routes, [root, root + "s"])
      .operations,
  ).toHaveLength(3);
});

const env = { CLOUDFLARE_API_TOKEN: "test", CLOUDFLARE_ACCOUNT_ID: "example" };
const active = { success: true, result: { status: "active" } };
test("preflight only tries approved reads and reports missing zone access separately", async () => {
  const request = vi.fn(async () => active);
  const operations = [
    "GET " + database,
    "POST " + database,
    "GET " + account + "/private",
    "GET /zones/{zone_id}/dns_records",
  ];
  const results = await cloudflareAccess(operations, false, env, request);
  expect(request.mock.calls).toEqual([
    ["GET " + account + "/tokens/verify", { path: { account_id: "example" } }],
    ["GET " + database, { path: { account_id: "example" } }],
  ]);
  expect(results.map((r) => r.status)).toEqual([
    "accessible",
    "untested, set CLOUDFLARE_TEST_ZONE_ID",
  ]);
});

test("user token verification and denied service access are distinct", async () => {
  const request = vi
    .fn()
    .mockResolvedValueOnce(active)
    .mockRejectedValueOnce(
      new CloudflareError({
        call: "GET " + database,
        path: database,
        status: 403,
        message: "private response",
      }),
    );
  const access = await cloudflareAccess(
    ["GET " + database],
    true,
    env,
    request,
  );
  expect(request).toHaveBeenCalledWith("GET /user/tokens/verify", {});
  expect(access).toEqual([
    { operation: "GET " + database, status: "denied (HTTP 403)" },
  ]);
});

test("missing, inactive and rejected credentials stop before service reads", async () => {
  const request = vi
    .fn()
    .mockResolvedValueOnce({ success: true, result: { status: "disabled" } })
    .mockRejectedValueOnce(new Error("private response"));
  const ops = ["GET " + database];
  await expect(cloudflareAccess(ops, false, {}, request)).rejects.toThrow(
    /CLOUDFLARE_API_TOKEN/,
  );
  await expect(cloudflareAccess(ops, false, env, request)).rejects.toThrow(
    /not active/,
  );
  await expect(cloudflareAccess(ops, false, env, request)).rejects.toThrow(
    /^Cloudflare token verification failed\. Check token type and credentials\.$/,
  );
  expect(request).toHaveBeenCalledTimes(2);
});

test("verification and list requests both use the supplied token", async () => {
  const tokens: string[] = [];
  vi.stubEnv("CLOUDFLARE_API_TOKEN", "other");
  vi.stubGlobal("fetch", async (_url: unknown, init: RequestInit) => {
    tokens.push(new Headers(init.headers).get("authorization") ?? "");
    return Response.json(active);
  });
  try {
    await cloudflareAccess(["GET " + database], false, env);
    expect(tokens).toEqual(["Bearer test", "Bearer test"]);
  } finally {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  }
});

test("empty Cloudflare responses never establish access", async () => {
  const request = vi
    .fn()
    .mockResolvedValueOnce(undefined)
    .mockResolvedValueOnce(active)
    .mockResolvedValueOnce(undefined);
  const operations = ["GET " + database];
  await expect(
    cloudflareAccess(operations, false, env, request),
  ).rejects.toThrow("Cloudflare token is not active");
  expect(request).toHaveBeenCalledTimes(1);
  expect(await cloudflareAccess(operations, false, env, request)).toEqual([
    { operation: operations[0], status: "unconfirmed" },
  ]);
});

test("a path that ends in $ takes one route and leaves its descendants to other services", () => {
  const routes = {
    "/examples": { get: {}, post: {} },
    "/examples/{example_id}": { delete: {} },
    "/examples/{example_id}/parts": { get: {} },
  };
  expect(
    cloudflareScope("cloudflare/example", routes, [
      "/examples$",
      "/examples/{example_id}$",
    ]).operations,
  ).toEqual([
    "GET /examples",
    "POST /examples",
    "DELETE /examples/{example_id}",
  ]);
  expect(() =>
    cloudflareScope("cloudflare/example", routes, ["/examples$", "/examples"]),
  ).toThrow(/Overlapping/);
  expect(() =>
    cloudflareScope("cloudflare/example", routes, ["/exam$"]),
  ).toThrow(/Unknown/);
});
