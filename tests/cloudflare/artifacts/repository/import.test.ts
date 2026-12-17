import { expect, test } from "vitest";
import { CloudflareAlreadyExistsError } from "../../../../blueprints/cloudflare/transport.ts";
import { workTree } from "../git.ts";
import {
  artifacts,
  expectError,
  failure,
  invalid,
  missing,
  newRepository,
  reserveNamespace,
  settle,
  until,
} from "../helpers.ts";

// A small public repository whose default branch is master.
const url = "https://github.com/octocat/Hello-World";
const target = () => ({ ...reserveNamespace(), name: "repo", url });

test("an import without options copies the remote default branch and reports main as the default branch", async () => {
  const at = target();
  const imported = await artifacts.importRepository(at);
  expect(imported).toMatchObject({
    name: "repo",
    description: null,
    default_branch: "main",
  });
  expect(await artifacts.getRepository(at)).toMatchObject({
    id: imported.id,
    default_branch: "main",
    read_only: false,
    source: `git:${url}.git`,
  });
  const { result } = await artifacts.listRefs(at);
  expect(result.head.target).toBe("refs/heads/master");
  expect(result.refs.map((r) => r.name)).toEqual(["refs/heads/master"]);
  const log = await artifacts.listCommits(at);
  expect(log.at(-1)?.parents).toEqual([]);
  expect(log.length).toBeGreaterThan(1);
});

test("an import with a branch and depth copies only that branch and the requested history", async () => {
  const at = target();
  await artifacts.importRepository({ ...at, branch: "test", depth: 1 });
  expect((await artifacts.getRepository(at)).default_branch).toBe("main");
  const { result } = await artifacts.listRefs(at);
  expect(result.head.target).toBe("refs/heads/test");
  expect(result.refs.map((r) => r.name)).toEqual(["refs/heads/test"]);
  const [head, ...older] = await artifacts.listCommits(at);
  expect(older).toEqual([]);
  // The commit still names its parents, which the import left out.
  expect(head!.parents.length).toBeGreaterThan(0);
  await missing(
    artifacts.getCommit({ ...at, hash: head!.parents[0]! }),
    "Commit not found",
  );
});

test("an import leaves out the tags of the remote", async () => {
  const at = { ...target(), url: "https://github.com/jonschlinkert/is-odd" };
  const git = await workTree();
  expect(await git.git("ls-remote", "--tags", at.url)).toContain("refs/tags/");
  await artifacts.importRepository(at);
  const { result } = await artifacts.listRefs(at);
  expect(result.refs.map((r) => r.kind)).toEqual(["branch"]);
});

test("an import leaves URL credentials out of source", async () => {
  const at = target();
  await artifacts.importRepository({
    ...at,
    url: url.replace("https://", "https://user:secret@"),
    depth: 1,
  });
  expect((await artifacts.getRepository(at)).source).toBe(`git:${url}.git`);
});

test.each([
  ["none", "Invalid URL", "10100"],
  [url.replace("https", "http"), "Must be an HTTPS URL", "10100"],
  [
    "https://example.com/x.git",
    "url must be an HTTPS git remote URL (e.g. https://github.com/owner/repo)",
    "10104",
  ],
])("an import refuses the URL %j", async (invalidUrl, message, code) => {
  const at = { ...target(), url: invalidUrl };
  await invalid(artifacts.importRepository(at), message, code);
  await missing(artifacts.getRepository(at), "Repository not found");
});

test("an import refuses a depth below 1", async () => {
  await invalid(
    artifacts.importRepository({ ...target(), depth: 0 }),
    "Too small: expected number to be >=1",
  );
});

test("an import of a missing branch or an inaccessible repository fails, and its name is free again after cleanup", async () => {
  for (const [options, code, status, message] of [
    [{ branch: "none" }, "10105", 404, 'Branch not found: "none".'],
    [
      { url: "https://github.com/octocat/bp-art-missing" },
      "10106",
      422,
      'Repository "{url}" requires authentication (HTTP {status}). Only public repositories can be imported.',
    ],
  ] as const) {
    const at = { ...target(), ...options };
    await invalid(artifacts.importRepository(at), message, code, status);
    await missing(artifacts.getRepository(at), "Repository not found");
    expectError(
      await failure(artifacts.createRepository(at)),
      CloudflareAlreadyExistsError,
      { code: "10201", status: 409, message: "repo already exists: repo" },
    );
    await until(
      () => settle(artifacts.createRepository(at)),
      (r) => r.ok,
    );
  }
});

test("an import refuses an existing name", async () => {
  const { at } = await newRepository();
  const before = await artifacts.getRepository(at);
  expectError(
    await failure(artifacts.importRepository({ ...at, url })),
    CloudflareAlreadyExistsError,
    { code: "10201", status: 409, message: "repo already exists: repo" },
  );
  expect(await artifacts.getRepository(at)).toEqual(before);
});
