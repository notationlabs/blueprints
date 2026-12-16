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
    /other path segments/,
  );
  expect(cloudflareScope(id, paths, [account + "/example"]).operations).toEqual(
    ["GET " + account + "/example"],
  );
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
