import { expect, onTestFinished, test, vi } from "vitest";
import { ok } from "../cloudflare/helpers.ts";
import { tryCreateKey } from "../cloudflare/workflows/concurrency-key/fixtures.ts";
import { uniqueName } from "../cloudflare/workflows/helpers.ts";

test.each(["disconnect", "500", "408", "409", "existing key", "success"])(
  "concurrency key cleanup after creation with %s",
  async (outcome) => {
    const name = uniqueName();
    const deleted: string[] = [];
    let attempted = false;
    vi.stubEnv("CLOUDFLARE_API_TOKEN", "test");
    vi.stubGlobal("fetch", async (href: string, init: RequestInit) => {
      const { pathname, searchParams } = new URL(href);
      if (init.method === "POST") {
        attempted = true;
        if (outcome === "disconnect") throw new Error("Disconnected");
        if (outcome === "success") return Response.json(ok({ id: "owned" }));
        return Response.json(
          { success: false, errors: [{ code: 1, message: "Failed" }] },
          { status: Number(outcome) },
        );
      }
      if (init.method === "DELETE") {
        deleted.push(pathname);
        return Response.json(ok({ status: "ok", success: true }));
      }
      if (pathname.endsWith("/owned")) {
        const message = "workflows.api.error.concurrency_key.not_found";
        return Response.json(
          { success: false, errors: [{ code: 10700, message }] },
          { status: 404 },
        );
      }
      const page = Number(searchParams.get("page"));
      const result =
        page === 1
          ? [{ name: name + "-other", id: "other" }]
          : [{ name, id: "owned" }];
      return Response.json({
        ...ok(result),
        result_info: {
          page,
          total_pages: attempted || outcome === "existing key" ? 2 : 1,
        },
      });
    });
    onTestFinished(() => {
      vi.unstubAllGlobals();
      vi.unstubAllEnvs();
      expect(deleted).toEqual(
        outcome === "409" || outcome === "existing key"
          ? []
          : ["/client/v4/accounts/a/workflows/concurrency/owned"],
      );
    });
    const request = tryCreateKey({ account_id: "a", name, limit: 1 });
    if (outcome === "success")
      await expect(request).resolves.toEqual({ id: "owned" });
    else await expect(request).rejects.toThrow();
    expect(attempted).toBe(outcome !== "existing key");
  },
);
