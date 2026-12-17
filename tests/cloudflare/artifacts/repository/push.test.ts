import { expect, test } from "vitest";
import { workTree } from "../git.ts";
import { artifacts, newRepository, sleep } from "../helpers.ts";

test("a write token can push to a repository that was created, forked or imported as read-only", async () => {
  const { at, created } = await newRepository({ read_only: true });
  const git = await workTree();
  const commit = await git.commit("first", { "a.txt": "a" });
  const forked = await artifacts.forkRepository({
    ...at,
    source_name: at.name,
    name: "forked",
    read_only: true,
  });
  const imported = await artifacts.importRepository({
    ...at,
    name: "imported",
    url: "https://github.com/octocat/Hello-World",
    depth: 1,
    read_only: true,
  });
  for (const repository of [created, forked, imported]) {
    const target = { ...at, name: repository.name };
    expect((await artifacts.getRepository(target)).read_only).toBe(true);
    const minted = await artifacts.createToken({ ...at, repo: target.name });
    for (const [token, branch] of [
      [repository.token, "initial"],
      [minted.plaintext, "minted"],
    ] as const) {
      const push = await git.remote(
        token,
        "push",
        repository.remote,
        `main:refs/heads/${branch}`,
      );
      expect(push.ok).toBe(true);
    }
    const { result } = await artifacts.listRefs(target);
    for (const branch of ["initial", "minted"]) {
      expect(result.refs).toContainEqual({
        name: `refs/heads/${branch}`,
        short_name: branch,
        kind: "branch",
        hash: commit,
      });
    }
  }
});

test("a push makes the branch readable at once and leaves last_push_at null and updated_at unchanged for a minute", async () => {
  const { at, created } = await newRepository();
  const before = await artifacts.getRepository(at);
  const git = await workTree();
  const commit = await git.commit("first", { "a.txt": "a" });
  const push = await git.remote(created.token, "push", created.remote, "main");
  expect(push.ok).toBe(true);
  expect((await artifacts.listRefs(at)).result.head).toEqual({
    target: "refs/heads/main",
    hash: commit,
  });
  await sleep(60_000);
  expect(await artifacts.getRepository(at)).toEqual(before);
  expect(before.last_push_at).toBeNull();
});

test("pushing another branch to an empty repository leaves HEAD on the missing default branch", async () => {
  const { at, created } = await newRepository();
  const git = await workTree("dev");
  await git.commit("first", { "a.txt": "a" });
  const push = await git.remote(created.token, "push", created.remote, "dev");
  expect(push.ok).toBe(true);
  const { result } = await artifacts.listRefs(at);
  expect(result.refs.map((r) => r.name)).toEqual(["refs/heads/dev"]);
  expect(result.head).toEqual({ target: "refs/heads/main", hash: null });
  expect((await artifacts.getRepository(at)).default_branch).toBe("main");
});
