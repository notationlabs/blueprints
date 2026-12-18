import { expect, test } from "vitest";
import {
  call,
  CloudflareAlreadyExistsError,
} from "../../../../blueprints/cloudflare/transport.ts";
import {
  account,
  artifacts,
  expectError,
  failure,
  invalid,
  missing,
  newRepository,
  reserveNamespace,
} from "../helpers.ts";

const PATTERN = "Invalid repo name: must match /^[a-zA-Z0-9][a-zA-Z0-9._-]*$/";
const url = "https://github.com/octocat/Hello-World";
const route = "/accounts/{account_id}/artifacts/namespaces/{namespace}/repos";

test("names are unique ignoring case, and reads accept any case and return the stored name", async () => {
  const at = { ...reserveNamespace(), name: "Repo" };
  await artifacts.createRepository(at);
  const lower = { ...at, name: "repo" };
  expectError(
    await failure(artifacts.createRepository(lower)),
    CloudflareAlreadyExistsError,
    { code: "10201", status: 409, message: "repo already exists: repo" },
  );
  const stored = await artifacts.getRepository(at);
  expect(stored.name).toBe("Repo");
  expect(await artifacts.getRepository(lower)).toEqual(stored);
});

test.each([
  ["-repo", PATTERN],
  ["re po", PATTERN],
  ["re/po", PATTERN],
])("a create, fork and import refuse the name %j", async (name, message) => {
  const { at } = await newRepository();
  for (const request of [
    () => artifacts.createRepository({ ...at, name }),
    () => artifacts.forkRepository({ ...at, source_name: "repo", name }),
  ]) {
    await invalid(request(), message, "10101");
  }
  await invalid(artifacts.importRepository({ ...at, name, url }), "{reason}");
  const { result } = await artifacts.listRepositories(at);
  expect(result.map((r) => r.name)).toEqual(["repo"]);
});

test("a create and a fork refuse a missing name", async () => {
  const { at } = await newRepository();
  const { name: _, ...unnamed } = at;
  await invalid(artifacts.createRepository(unnamed as never), PATTERN, "10101");
  await invalid(
    artifacts.forkRepository({ ...unnamed, source_name: "repo" } as never),
    PATTERN,
    "10101",
  );
});

test("a create, fork and import refuse a name over 256 characters", async () => {
  const { at } = await newRepository();
  const name = "x".repeat(257);
  for (const request of [
    () => artifacts.createRepository({ ...at, name }),
    () => artifacts.forkRepository({ ...at, source_name: "repo", name }),
    () => artifacts.importRepository({ ...at, name, url }),
  ]) {
    await invalid(
      request(),
      'Invalid repo name "{name}": new repo names must be at most 256 characters (got 257).',
      "10101",
    );
  }
});

test("a create accepts names of 1 and 256 characters, a trailing hyphen and .git", async () => {
  const at = reserveNamespace();
  for (const name of ["a", "b-", "c.git", "x".repeat(256)]) {
    const { id } = await artifacts.createRepository({ ...at, name });
    expect((await artifacts.getRepository({ ...at, name })).id).toBe(id);
  }
});

test("a create and a fork refuse a description over 1024 characters or null, and an empty one is kept", async () => {
  const { at } = await newRepository({ description: "" });
  expect((await artifacts.getRepository(at)).description).toBe("");
  await artifacts.createRepository({
    ...at,
    name: "longest",
    description: "d".repeat(1024),
  });
  for (const description of ["d".repeat(1025), null]) {
    const input = { ...at, name: "other", description } as never;
    await invalid(
      artifacts.createRepository(input),
      "Invalid description: must be 1024 characters or fewer",
    );
    await invalid(
      artifacts.forkRepository({
        ...(input as object),
        source_name: "repo",
      } as never),
      PATTERN,
      "10101",
    );
  }
});

test.each(["", "-a", "a..b", "a/", "a.", "a b", "b".repeat(257)])(
  "a create refuses the default branch %j",
  async (default_branch) => {
    const at = { ...reserveNamespace(), name: "repo" };
    await invalid(
      artifacts.createRepository({ ...at, default_branch }),
      "Invalid default_branch: {reason}",
    );
    await missing(artifacts.getRepository(at), "Repository not found");
  },
);

test("a create accepts a default branch of 256 characters", async () => {
  const default_branch = "b".repeat(256);
  const { at } = await newRepository({ default_branch });
  expect((await artifacts.getRepository(at)).default_branch).toBe(
    default_branch,
  );
});

test("a create and a fork report a wrongly typed read_only as an invalid name, and an import names read_only", async () => {
  const { at } = await newRepository();
  const input = { ...at, name: "other", read_only: "yes" as never };
  for (const request of [
    () => artifacts.createRepository(input),
    () => artifacts.forkRepository({ ...input, source_name: "repo" }),
  ]) {
    await invalid(request(), PATTERN, "10101");
  }
  await invalid(
    artifacts.importRepository({ ...input, url }),
    "Invalid input: expected boolean, received string",
  );
});

test("create, fork and import ignore an unknown property", async () => {
  const { at } = await newRepository();
  const path = { ...account, namespace: at.namespace };
  await call(`POST ${route}`, {
    path,
    body: { name: "created", color: "blue" },
  });
  await call(`POST ${route}/{name}/fork`, {
    path: { ...path, name: "repo" },
    body: { name: "forked", color: "blue" },
  });
  await call(`POST ${route}/{name}/import`, {
    path: { ...path, name: "imported" },
    body: { url, depth: 1, description: "ignored", color: "blue" },
  });
  for (const name of ["created", "forked", "imported"]) {
    const read = await artifacts.getRepository({ ...at, name });
    expect(read.description).toBeNull();
    expect(read).not.toHaveProperty("color");
  }
});

// Each call that names a repository in its path.
const object = "a".repeat(40);
const calls = (at: { account_id: string; namespace: string; name: string }) => [
  artifacts.getRepository(at),
  artifacts.deleteRepository(at),
  artifacts.listRefs(at),
  artifacts.listCommits(at),
  artifacts.listTree(at),
  artifacts.getCommit({ ...at, hash: object }),
  artifacts.getTree({ ...at, hash: object }),
  artifacts.getBlob({ ...at, hash: object }),
  artifacts.getFile({ ...at, ref: "main", path: "a" }),
  artifacts.getRawFile({ ...at, ref: "main", path: "a" }),
  artifacts.shallowForkRepository({
    ...at,
    source: { namespace: at.namespace, name: "repo" },
    commit: object,
  }),
];

test("calls on a repository refuse an invalid name in the path", async () => {
  const { at } = await newRepository();
  for (const result of await Promise.allSettled([
    ...calls({ ...at, name: "-repo" }),
    artifacts.forkRepository({ ...at, source_name: "-repo", name: "fork" }),
  ])) {
    const error = result.status === "rejected" ? result.reason : undefined;
    expect([error?.status, error?.code]).toEqual([400, "10100"]);
  }
});

test("calls on a missing repository answer not found", async () => {
  const { at } = await newRepository();
  const requests = [
    ...calls({ ...at, name: "missing" }),
    artifacts.forkRepository({ ...at, source_name: "missing", name: "fork" }),
  ];
  for (const result of await Promise.allSettled(requests)) {
    const error = result.status === "rejected" ? result.reason : undefined;
    expect([error?.status, error?.code, error?.message]).toEqual([
      404,
      "10200",
      "Repository not found",
    ]);
  }
});
