import { expect, test } from "vitest";
import { CloudflarePreconditionError } from "../../../../blueprints/cloudflare/transport.ts";
import { account, artifacts, failure, uniqueName } from "../helpers.ts";

// The namespace is never created, because no REST call could delete it.
test("Cloudflare refuses calls with two dots in a row in the namespace name", async () => {
  const at = { ...account, namespace: `${uniqueName()}..x`, name: "repo" };
  const hash = "a".repeat(40);
  const repositoryCalls = [
    () => artifacts.getRepository(at),
    () => artifacts.deleteRepository(at),
    () => artifacts.listRefs(at),
    () => artifacts.listCommits(at),
    () => artifacts.listTree(at),
    () => artifacts.getCommit({ ...at, hash }),
    () => artifacts.getTree({ ...at, hash }),
    () => artifacts.getBlob({ ...at, hash }),
    () => artifacts.getFile({ ...at, ref: "main", path: "a" }),
    () => artifacts.getRawFile({ ...at, ref: "main", path: "a" }),
    () => artifacts.listTokens(at),
    () =>
      artifacts.importRepository({
        ...at,
        url: "https://github.com/octocat/Hello-World",
      }),
    () =>
      artifacts.forkRepository({ ...at, source_name: "repo", name: "fork" }),
    () =>
      artifacts.shallowForkRepository({
        ...at,
        source: { namespace: uniqueName(), name: "repo" },
        commit: hash,
      }),
  ];
  for (const request of [
    () => artifacts.getNamespace(at),
    () => artifacts.deleteNamespace(at),
    () => artifacts.listRepositories(at),
    () => artifacts.createRepository(at),
    () => artifacts.createToken({ ...at, repo: at.name }),
    ...repositoryCalls,
    () => artifacts.deleteToken({ ...at, id: "z".repeat(16) }),
  ]) {
    const error = await failure(request());
    expect(error).toBeInstanceOf(CloudflarePreconditionError);
    expect(error.status).toBe(403);
    expect(error.code).toBeUndefined();
    expect(error.body).toContain("<!DOCTYPE html>");
  }
});
