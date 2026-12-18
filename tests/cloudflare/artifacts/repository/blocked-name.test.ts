import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, onTestFinished, test } from "vitest";
import { getPlatformProxy } from "wrangler";
import { CloudflarePreconditionError } from "../../../../blueprints/cloudflare/transport.ts";
import { artifacts, failure, reserveNamespace } from "../helpers.ts";

/**
 * Deletes a repository through the Workers binding, which does not send the
 * name in a URL.
 */
async function deleteWithBinding(namespace: string, name: string) {
  const directory = await mkdtemp(join(tmpdir(), "bp-art-"));
  try {
    const configPath = join(directory, "wrangler.json");
    await writeFile(
      configPath,
      JSON.stringify({
        name: "bp-art-cleanup",
        compatibility_date: "2026-12-16",
        artifacts: [{ binding: "ARTIFACTS", namespace, remote: true }],
      }),
    );
    const { env, dispose } = await getPlatformProxy<{
      ARTIFACTS: { delete(name: string): Promise<boolean> };
    }>({ configPath, persist: false });
    try {
      return await env.ARTIFACTS.delete(name);
    } finally {
      await dispose();
    }
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

test("a name with two dots in a row can be created, but Cloudflare refuses calls with it in the path", async () => {
  const at = { ...reserveNamespace(), name: "a..b" };
  // This runs before the namespace is deleted, which needs it to be empty.
  onTestFinished(async () => {
    await deleteWithBinding(at.namespace, at.name);
  });
  // Without the binding, the repository could not be deleted.
  await artifacts.createRepository({ ...at, name: "plain" });
  expect(await deleteWithBinding(at.namespace, "plain")).toBe(true);
  expect((await artifacts.createRepository(at)).name).toBe("a..b");
  const hash = "a".repeat(40);
  for (const request of [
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
        depth: 1,
      }),
    () =>
      artifacts.forkRepository({ ...at, source_name: at.name, name: "fork" }),
    () =>
      artifacts.shallowForkRepository({
        ...at,
        source: { namespace: at.namespace, name: "plain" },
        commit: hash,
      }),
  ]) {
    const error = await failure(request());
    expect(error).toBeInstanceOf(CloudflarePreconditionError);
    expect(error.status).toBe(403);
    expect(error.code).toBeUndefined();
    expect(error.body).toContain("<!DOCTYPE html>");
  }
  // A call with the name in its body still finds the repository.
  await artifacts.createToken({ ...at, repo: at.name });
  const { result } = await artifacts.listRepositories(at);
  expect(result.map((r) => r.name)).toEqual(["a..b"]);
});
