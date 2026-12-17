import { expect, test } from "vitest";
import { CloudflarePreconditionError } from "../../../../blueprints/cloudflare/transport.ts";
import { account, artifacts, failure, uniqueName } from "../helpers.ts";

// The namespace is never created, because no REST call could delete it.
test("Cloudflare refuses calls with two dots in a row in the namespace name", async () => {
  const at = { ...account, namespace: `${uniqueName()}..x`, name: "repo" };
  for (const request of [
    () => artifacts.getNamespace(at),
    () => artifacts.deleteNamespace(at),
    () => artifacts.listRepositories(at),
    () => artifacts.createRepository(at),
    () => artifacts.createToken({ ...at, repo: at.name }),
    () => artifacts.deleteToken({ ...at, id: "z".repeat(16) }),
  ]) {
    const error = await failure(request());
    expect(error).toBeInstanceOf(CloudflarePreconditionError);
    expect(error.status).toBe(403);
    expect(error.code).toBeUndefined();
    expect(error.body).toContain("<!DOCTYPE html>");
  }
});
