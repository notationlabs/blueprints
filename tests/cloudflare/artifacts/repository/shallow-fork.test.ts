import { expect, test } from "vitest";
import {
  call,
  CloudflarePreconditionError,
} from "../../../../blueprints/cloudflare/transport.ts";
import { workTree } from "../git.ts";
import {
  artifacts,
  expectError,
  failure,
  invalid,
  missing,
  newRepository,
  reserveNamespace,
} from "../helpers.ts";

async function source() {
  const { at, created } = await newRepository();
  const git = await workTree();
  const first = await git.commit("first", { "a.txt": "a", "d/b.txt": "b" });
  const commit = await git.commit("second", { "a.txt": "c" });
  const push = await git.remote(created.token, "push", created.remote, "main");
  expect(push.ok).toBe(true);
  const target = { ...at, name: "target" };
  const input = {
    ...target,
    source: { namespace: at.namespace, name: at.name },
    commit,
  };
  return { at, git, first, commit, target, input };
}

test("a shallow fork writes the files of one commit as a new commit without parents", async () => {
  const { at, commit, target, input } = await source();
  await artifacts.createRepository({ ...target, default_branch: "trunk" });
  const forked = await artifacts.shallowForkRepository(input);
  const original = await artifacts.getCommit({ ...at, hash: commit });
  expect(forked).toEqual({
    head: expect.stringMatching(/^[0-9a-f]{40}$/),
    tree: original.treeHash,
    source_commit: commit,
    objects: expect.any(Number),
  });
  expect(forked.head).not.toBe(commit);
  expect(await artifacts.listCommits(target)).toEqual([
    { ...original, hash: forked.head, parents: [] },
  ]);
  const { result } = await artifacts.listRefs(target);
  expect(result.refs.map((r) => r.name)).toEqual(["refs/heads/trunk"]);
  expect((await artifacts.getRepository(target)).source).toBeNull();
});

test("repeating a shallow fork returns the same commit, and another message or commit is refused", async () => {
  const { first, target, input } = await source();
  await artifacts.createRepository(target);
  const forked = await artifacts.shallowForkRepository({
    ...input,
    message: "copied",
  });
  expect(
    await artifacts.shallowForkRepository({
      ...input,
      commit: input.commit.toUpperCase(),
      message: "copied",
    }),
  ).toEqual(forked);
  for (const change of [{ message: "other" }, { commit: first }]) {
    expectError(
      await failure(artifacts.shallowForkRepository({ ...input, ...change })),
      CloudflarePreconditionError,
      {
        code: "10201",
        status: 409,
        message: "A shallow fork target must be an empty repository.",
      },
    );
  }
  const log = await artifacts.listCommits(target);
  expect(log.map((c) => [c.hash, c.message])).toEqual([
    [forked.head, "copied"],
  ]);
});

test("a shallow fork can write to an empty read-only repository", async () => {
  const { target, input } = await source();
  await artifacts.createRepository({ ...target, read_only: true });
  const { head } = await artifacts.shallowForkRepository(input);
  expect((await artifacts.getRepository(target)).read_only).toBe(true);
  expect((await artifacts.listRefs(target)).result.head.hash).toBe(head);
});

test("a shallow fork crosses namespaces and jurisdictions", async () => {
  const { input } = await source();
  const target = { ...reserveNamespace(), name: "target" };
  await artifacts.createNamespace({ ...target, jurisdiction: "eu" });
  await artifacts.createRepository(target);
  const { head } = await artifacts.shallowForkRepository({
    ...input,
    ...target,
  });
  expect((await artifacts.listRefs(target)).result.head.hash).toBe(head);
});

test("a shallow fork refuses invalid input, objects that are not commits and missing resources", async () => {
  const { at, git, target, input } = await source();
  await artifacts.createRepository(target);
  const tree = await git.git("rev-parse", "HEAD^{tree}");
  for (const [change, message, status] of [
    [{ commit: "main" }, "Must be a 40-character SHA-1 hex hash", 400],
    [
      { commit: tree },
      "Invalid object requested. SHA must identify a commit. {hash} is a tree.",
      422,
    ],
    [{ message: "" }, "Too small: {reason}", 400],
    [{ message: "a\0b" }, "Must not contain NUL", 400],
    [{ message: "m".repeat(65_537) }, "Too big: {reason}", 400],
  ] as const) {
    await invalid(
      artifacts.shallowForkRepository({ ...input, ...change }),
      message,
      "10100",
      status,
    );
  }
  await missing(
    artifacts.shallowForkRepository({ ...input, commit: "a".repeat(40) }),
    "Commit not found",
  );
  for (const change of [
    { name: "missing" },
    { source: { namespace: at.namespace, name: "missing" } },
  ]) {
    await missing(
      artifacts.shallowForkRepository({ ...input, ...change }),
      "Repository not found",
    );
  }

  const { source: from, commit } = input;
  for (const body of [
    { source: from, commit, color: "blue" },
    { source: { ...from, color: "blue" }, commit },
  ]) {
    const error = await failure(
      call(
        "POST /accounts/{account_id}/artifacts/namespaces/{namespace}/repos/{name}/shallow-fork",
        { path: target, body },
      ),
    );
    expect([error.status, error.code, error.message]).toEqual([
      400,
      "10100",
      'Unrecognized key: "color"',
    ]);
  }
  expect((await artifacts.listRefs(target)).result.refs).toEqual([]);
});
