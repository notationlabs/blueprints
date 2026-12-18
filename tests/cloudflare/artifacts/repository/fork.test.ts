import { expect, test } from "vitest";
import { CloudflareAlreadyExistsError } from "../../../../blueprints/cloudflare/transport.ts";
import { workTree } from "../git.ts";
import {
  artifacts,
  expectError,
  failure,
  missing,
  newRepository,
} from "../helpers.ts";

// A repository with a default branch, another branch with its own commit, and
// a tag.
async function source() {
  const { at, created } = await newRepository({
    description: "source",
    default_branch: "trunk",
    read_only: true,
  });
  const git = await workTree("trunk");
  await git.commit("first", { "a.txt": "a" });
  const trunk = await git.commit("second", { "a.txt": "b" });
  await git.git("tag", "v1");
  await git.git("checkout", "-q", "-b", "feature");
  const feature = await git.commit("feature", { "f.txt": "f" });
  const push = await git.remote(
    created.token,
    "push",
    created.remote,
    "trunk",
    "feature",
    "v1",
  );
  expect(push.ok).toBe(true);
  const refs = [
    { name: "refs/heads/feature", hash: feature },
    { name: "refs/heads/trunk", hash: trunk },
    { name: "refs/tags/v1", hash: trunk },
  ];
  return { at, fork: { ...at, source_name: at.name, name: "fork" }, refs };
}

async function refsOf(at: Parameters<typeof artifacts.listRefs>[0]) {
  const { result } = await artifacts.listRefs(at);
  return result.refs.map(({ name, hash }) => ({ name, hash }));
}

test("a fork has all branches, tags and history, and does not inherit the description or the read_only flag", async () => {
  const { at, fork, refs } = await source();
  const forked = await artifacts.forkRepository(fork);
  expect(forked).toMatchObject({ name: "fork", description: null });
  expect(forked.objects).toBeGreaterThan(0);
  expect(await artifacts.getRepository(fork)).toMatchObject({
    id: forked.id,
    description: null,
    read_only: false,
    source: `artifacts:${at.namespace}/repo`,
  });
  expect(await refsOf(fork)).toEqual(refs);
  const log = await artifacts.listCommits({ ...fork, ref: "feature" });
  expect(log.map((c) => c.message)).toEqual(["feature", "second", "first"]);

  const described = { ...fork, name: "described", description: "mine" };
  await artifacts.forkRepository({ ...described, read_only: true });
  expect(await artifacts.getRepository(described)).toMatchObject({
    description: "mine",
    read_only: true,
  });
});

test("a fork with default_branch_only still copies every branch and tag", async () => {
  const { fork, refs } = await source();
  await artifacts.forkRepository({ ...fork, default_branch_only: true });
  expect(await refsOf(fork)).toEqual(refs);
  const log = await artifacts.listCommits({ ...fork, ref: "feature" });
  expect(log[0]?.message).toBe("feature");
});

test("a fork reports main as its default branch while its HEAD follows the source", async () => {
  const { at, fork } = await source();
  expect((await artifacts.getRepository(at)).default_branch).toBe("trunk");
  expect((await artifacts.forkRepository(fork)).default_branch).toBe("main");
  expect((await artifacts.getRepository(fork)).default_branch).toBe("main");
  const { result } = await artifacts.listRefs(fork);
  expect(result.head.target).toBe("refs/heads/trunk");
});

test("a fork refuses an existing name, including its source, and a missing source", async () => {
  const { at, fork } = await source();
  await artifacts.createRepository(fork);
  const before = await artifacts.getRepository(fork);
  for (const name of ["fork", "repo"]) {
    expectError(
      await failure(artifacts.forkRepository({ ...fork, name })),
      CloudflareAlreadyExistsError,
      { code: "10201", status: 409, message: `repo already exists: ${name}` },
    );
  }
  expect(await artifacts.getRepository(fork)).toEqual(before);
  await missing(
    artifacts.forkRepository({ ...at, source_name: "none", name: "new" }),
    "Repository not found",
  );
});

test("an empty repository can be forked", async () => {
  const { at } = await newRepository();
  const fork = { ...at, source_name: at.name, name: "fork" };
  expect((await artifacts.forkRepository(fork)).objects).toBe(0);
  expect(await refsOf(fork)).toEqual([]);
});

test("a fork keeps its content and source after the source repository is deleted", async () => {
  const { at, fork, refs } = await source();
  await artifacts.forkRepository(fork);
  const before = await artifacts.getRepository(fork);
  await artifacts.deleteRepository(at);
  await missing(artifacts.getRepository(at), "Repository not found");
  expect(await artifacts.getRepository(fork)).toEqual(before);
  expect(await refsOf(fork)).toEqual(refs);
  const file = await artifacts.getFile({
    ...fork,
    ref: "trunk",
    path: "a.txt",
  });
  expect(new TextDecoder().decode(file.body)).toBe("b");
});

test("ten forks of one source at the same time all succeed, and take less time than five forks in turn", async () => {
  const { at } = await newRepository();
  const from = { ...at, name: "source" };
  await artifacts.importRepository({
    ...from,
    url: "https://github.com/pallets/flask",
  });
  const fork = (name: string) =>
    artifacts.forkRepository({ ...at, source_name: from.name, name });
  const time = async (work: () => Promise<unknown>) => {
    const started = Date.now();
    await work();
    return Date.now() - started;
  };
  // The first fork of a source can take longer than later ones.
  await fork("first");
  const inTurn = await time(async () => {
    for (let i = 0; i < 5; i++) await fork(`turn-${i}`);
  });
  const names = Array.from({ length: 10 }, (_, i) => `together-${i}`);
  const together = await time(() => Promise.all(names.map(fork)));
  expect(together).toBeLessThan(inTurn);
  const head = (await artifacts.listRefs(from)).result.head;
  for (const name of names) {
    expect((await artifacts.listRefs({ ...at, name })).result.head).toEqual(
      head,
    );
  }
});
