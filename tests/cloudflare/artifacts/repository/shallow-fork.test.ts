import { randomBytes } from "node:crypto";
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

test("a shallow fork copies a commit with a submodule", async () => {
  const { at, git, first, target, input } = await source();
  await artifacts.createRepository(target);
  await git.git(
    "update-index",
    "--add",
    "--cacheinfo",
    `160000,${first},submodule`,
  );
  await git.git("commit", "-q", "-m", "submodule");
  const { token, remote } = {
    token: (await artifacts.createToken({ ...at, repo: at.name })).plaintext,
    remote: (await artifacts.getRepository(at)).remote,
  };
  expect((await git.remote(token, "push", remote, "main")).ok).toBe(true);
  const commit = await git.git("rev-parse", "HEAD");
  await artifacts.shallowForkRepository({ ...input, commit });
  const { result } = await artifacts.listTree(target);
  expect(result.entries).toContainEqual(
    expect.objectContaining({
      name: "submodule",
      type: "gitlink",
      hash: first,
    }),
  );
});

test("shallow forks to the same target at the same time can answer 503 with Retry-After, and succeed when repeated", async () => {
  const { target, input } = await source();
  const { account_id, namespace, name, ...body } = input;
  let busy: Response | undefined;
  // Whether the writes overlap depends on timing, so repeat them.
  for (let round = 0; round < 10 && !busy; round++) {
    const to = { ...target, name: `target-${round}` };
    await artifacts.createRepository(to);
    const responses = await Promise.all(
      Array.from({ length: 8 }, () =>
        fetch(
          `https://api.cloudflare.com/client/v4/accounts/${account_id}/artifacts/namespaces/${namespace}/repos/${to.name}/shallow-fork`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify(body),
          },
        ),
      ),
    );
    busy = responses.find((r) => r.status === 503);
    const done = await artifacts.shallowForkRepository({ ...input, ...to });
    expect((await artifacts.listRefs(to)).result.head.hash).toBe(done.head);
  }
  expect(Number(busy?.headers.get("retry-after"))).toBeGreaterThan(0);
  expect(await busy?.json()).toMatchObject({
    errors: [
      { code: 10401, message: "Git receive-pack is busy; retry later." },
    ],
  });
});

test("a shallow fork refuses a file that Cloudflare compresses to more than 32 MiB, although a push accepted it", async () => {
  const { at, created } = await newRepository();
  const target = { ...at, name: "target" };
  await artifacts.createRepository(target);
  const git = await workTree();
  // Random bytes do not compress. Without compression the file just fits,
  // and the higher level that Cloudflare uses adds more overhead.
  await git.git("config", "core.compression", "0");
  await git.git("config", "pack.compression", "0");
  const commit = await git.commit("large", {
    "large.bin": randomBytes(33_554_432 - 5000),
  });
  const push = await git.remote(created.token, "push", created.remote, "main");
  expect(push.ok).toBe(true);
  await invalid(
    artifacts.shallowForkRepository({
      ...target,
      source: { namespace: at.namespace, name: at.name },
      commit,
    }),
    "Object {hash} would be stored as {size} compressed bytes, over the 33554432-byte read limit.",
    "10100",
    422,
  );
  expect((await artifacts.listRefs(target)).result.refs).toEqual([]);
});

test("ten shallow forks of one source at the same time each take less than twice as long as one alone", async () => {
  const { at, created } = await newRepository();
  const git = await workTree();
  const commit = await git.commit("source", {
    "a.bin": randomBytes(2_000_000),
  });
  expect(
    (await git.remote(created.token, "push", created.remote, "main")).ok,
  ).toBe(true);
  const shallowFork = async (name: string) => {
    await artifacts.createRepository({ ...at, name });
    const started = Date.now();
    await artifacts.shallowForkRepository({
      ...at,
      name,
      source: { namespace: at.namespace, name: at.name },
      commit,
    });
    return Date.now() - started;
  };
  // The first shallow fork of a source can take longer than later ones.
  await shallowFork("first");
  let alone = 0;
  for (let i = 0; i < 5; i++) alone += (await shallowFork(`turn-${i}`)) / 5;
  const together = await Promise.all(
    Array.from({ length: 10 }, (_, i) => shallowFork(`together-${i}`)),
  );
  // Shallow forks that ran one after another would take up to ten times as
  // long as one alone.
  expect(Math.max(...together)).toBeLessThan(2 * alone);
});
