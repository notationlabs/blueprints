import { expect, test } from "vitest";
import { workTree } from "../git.ts";
import { artifacts, invalid, missing, newRepository } from "../helpers.ts";

const text = (file: { body: Uint8Array }) =>
  new TextDecoder().decode(file.body);
const IMMUTABLE = "public, max-age=31536000, immutable";

// Pushes two commits with a directory, a script and a symbolic link, the
// branch feat/x and an annotated tag.
async function content() {
  const { at, created } = await newRepository();
  const git = await workTree();
  const first = await git.commit("first", { "a.txt": "one" });
  await git.link("a.txt", "link");
  const second = await git.commit("second\n\nbody", {
    "a.txt": "two",
    "d/b.txt": "b",
    "d/e/c.txt": "c",
    "page.html": "<p>page</p>",
    "data.json": '{"success":false}',
    "image.svg": "<svg/>",
    "code.js": "1",
    "bytes.bin": "\0\x01\x02",
  });
  await git.git("tag", "-a", "v1", "-m", "tag");
  await git.git("branch", "feat/x");
  const push = async (...refs: string[]) => {
    const pushed = await git.remote(
      created.token,
      "push",
      created.remote,
      ...refs,
    );
    expect(pushed.ok).toBe(true);
  };
  await push("main", "feat/x", "v1");
  const hash = (name: string) => git.git("rev-parse", name);
  return { at, git, push, first, second, hash };
}

test("refs lists branches and tags in name order with the commit of an annotated tag, and pages with a cursor", async () => {
  const { at, second, hash } = await content();
  const refs = [
    {
      name: "refs/heads/feat/x",
      short_name: "feat/x",
      kind: "branch",
      hash: second,
    },
    {
      name: "refs/heads/main",
      short_name: "main",
      kind: "branch",
      hash: second,
    },
    {
      name: "refs/tags/v1",
      short_name: "v1",
      kind: "tag",
      hash: await hash("v1"),
      peeled_hash: second,
    },
  ];
  const all = await artifacts.listRefs(at);
  expect(all).toEqual({
    result: { head: { target: "refs/heads/main", hash: second }, refs },
    result_info: { per_page: 100, count: 3 },
  });
  const options = { ...at, prefix: "refs/heads/", limit: 1 };
  const page = await artifacts.listRefs(options);
  expect(page.result.refs).toEqual([refs[0]]);
  const last = await artifacts.listRefs({
    ...options,
    cursor: page.result_info.cursor,
  });
  expect(last.result.refs).toEqual([refs[1]]);
  expect(last.result_info.cursor).toBeUndefined();
});

test("refs refuses an invalid prefix or limit, and lists none in an empty repository", async () => {
  const { at } = await newRepository();
  expect((await artifacts.listRefs(at)).result).toEqual({
    head: { target: "refs/heads/main", hash: null },
    refs: [],
  });
  await invalid(
    artifacts.listRefs({ ...at, prefix: "heads/" }),
    'prefix must be a valid git ref prefix starting with "refs/"',
  );
  await invalid(
    artifacts.listRefs({ ...at, limit: 101 }),
    "limit must be at most 100",
  );
});

test("log follows first parents from a branch, tag or commit, newest first", async () => {
  const { at, git, push, first, second } = await content();
  await git.git("checkout", "-q", "-b", "side", first);
  await git.commit("side", { "side.txt": "side" });
  await git.git("checkout", "-q", "main");
  await git.git("merge", "-q", "--no-ff", "-m", "merge", "side");
  await push("main");
  const log = async (options: { ref?: string; offset?: number } = {}) =>
    (await artifacts.listCommits({ ...at, ...options })).map((c) => c.message);
  expect(await log()).toEqual(["merge", "second\n\nbody", "first"]);
  expect(await log({ offset: 1 })).toEqual(["second\n\nbody", "first"]);
  for (const ref of ["v1", "feat/x", second]) {
    expect(await log({ ref })).toEqual(["second\n\nbody", "first"]);
  }
});

test("log answers an empty list for an unknown ref and an empty repository", async () => {
  const { at } = await content();
  expect(await artifacts.listCommits({ ...at, ref: "none" })).toEqual([]);
  const empty = await newRepository();
  expect(await artifacts.listCommits(empty.at)).toEqual([]);
});

test("log returns 50 commits by default and at most 1,000 for any limit", async () => {
  const { at, created } = await newRepository();
  const git = await workTree();
  const commits = Array.from(
    { length: 1005 },
    (_, i) =>
      `commit refs/heads/main\ncommitter T <t@example.com> ${1_700_000_000 + i} +0000\ndata 1\nc\n`,
  ).join("\n");
  expect(
    (await git.run(["fast-import", "--quiet"], { input: commits })).ok,
  ).toBe(true);
  const push = await git.remote(created.token, "push", created.remote, "main");
  expect(push.ok).toBe(true);
  const count = async (options: { limit?: number; offset?: number }) =>
    (await artifacts.listCommits({ ...at, ...options })).length;
  expect(await count({})).toBe(50);
  expect(await count({ limit: 5000 })).toBe(1000);
  expect(await count({ limit: 1000, offset: 1000 })).toBe(5);
});

test("log refuses a limit below 1 and a negative offset", async () => {
  const { at } = await newRepository();
  await invalid(
    artifacts.listCommits({ ...at, limit: 0 }),
    "Too small: {reason}",
  );
  await invalid(
    artifacts.listCommits({ ...at, offset: -1 }),
    "Too small: {reason}",
  );
});

test("a commit can be read by its hash, and other hashes are refused or not found", async () => {
  const { at, first, second, hash } = await content();
  const person = { name: "Test", email: "test@example.com" };
  const read = await artifacts.getCommit({ ...at, hash: second });
  expect(read).toEqual({
    hash: second,
    treeHash: await hash("main^{tree}"),
    message: "second\n\nbody",
    author: person,
    committer: person,
    parents: [first],
    authoredAt: expect.any(Number),
    committedAt: expect.any(Number),
  });
  expect(Math.abs(read.committedAt - Date.now() / 1000)).toBeLessThan(600);
  for (const other of [second.toUpperCase(), second.slice(0, 8)]) {
    await invalid(
      artifacts.getCommit({ ...at, hash: other }),
      "Invalid SHA-1 hash",
    );
  }
  for (const other of [await hash("main^{tree}"), "a".repeat(40)]) {
    await missing(
      artifacts.getCommit({ ...at, hash: other }),
      "Commit not found",
    );
  }
});

test("tree lists a directory, or everything below it when recursive, and stops at max_depth", async () => {
  const { at, hash } = await content();
  const paths = (tree: Awaited<ReturnType<typeof artifacts.listTree>>) =>
    tree.result.entries.map((e) => e.path);
  const root = await artifacts.listTree(at);
  expect(root.result).toMatchObject({
    tree_hash: await hash("main^{tree}"),
    path: "",
    truncated: false,
  });
  expect(root.result.entries).toEqual(
    expect.arrayContaining([
      {
        name: "a.txt",
        path: "a.txt",
        mode: "100644",
        hash: await hash("main:a.txt"),
        type: "blob",
        size: 3,
      },
      {
        name: "d",
        path: "d",
        mode: "40000",
        hash: await hash("main:d"),
        type: "tree",
      },
      expect.objectContaining({ name: "link", type: "symlink" }),
    ]),
  );
  const directory = await artifacts.listTree({ ...at, path: "d" });
  expect(directory.result.path).toBe("d");
  expect(paths(directory)).toEqual(["b.txt", "e"]);
  const recursive = { ...at, path: "d", recursive: true };
  expect(paths(await artifacts.listTree(recursive))).toEqual([
    "b.txt",
    "e",
    "e/c.txt",
  ]);
  const shallow = await artifacts.listTree({ ...recursive, max_depth: 1 });
  expect(paths(shallow)).toEqual(["b.txt", "e"]);
  expect(shallow.result.truncated).toBe(true);
  expect(shallow.result_info.cursor).toBeUndefined();
});

test("tree pages stay on the same commit when the branch moves, and the cursor needs the same query", async () => {
  const { at, git, push } = await content();
  const whole = await artifacts.listTree({ ...at, recursive: true });
  const query = { ...at, recursive: true, limit: 4 };
  const first = await artifacts.listTree(query);
  expect(first.result.truncated).toBe(true);
  await git.commit("third", { "zz.txt": "z" });
  await push("main");

  const { cursor } = first.result_info;
  await invalid(
    artifacts.listTree({ ...at, limit: 4, cursor }),
    "cursor does not match the requested tree query options",
  );
  const entries = [...first.result.entries];
  for (let next = cursor; next;) {
    const page = await artifacts.listTree({ ...query, cursor: next });
    expect(page.result.tree_hash).toBe(first.result.tree_hash);
    entries.push(...page.result.entries);
    next = page.result_info.cursor;
  }
  expect(entries).toEqual(whole.result.entries);
  const moved = await artifacts.listTree(at);
  expect(moved.result.entries.map((e) => e.name)).toContain("zz.txt");
});

test("tree answers not found for a file path, an unknown ref and an empty repository", async () => {
  const { at } = await content();
  const empty = await newRepository();
  for (const input of [
    { ...at, path: "a.txt" },
    { ...at, ref: "none" },
    empty.at,
  ]) {
    await missing(artifacts.listTree(input), "Tree not found");
  }
});

test("a tree can be read by its hash or a commit hash, and a blob or tag hash is refused", async () => {
  const { at, second, hash } = await content();
  const listed = await artifacts.listTree(at);
  const entries = listed.result.entries.map(({ path: _, size, ...entry }) => ({
    ...entry,
    size,
  }));
  for (const object of [await hash("main^{tree}"), second]) {
    const read = await artifacts.getTree({ ...at, hash: object });
    expect(read.map(({ name, hash }) => [name, hash])).toEqual(
      entries.map(({ name, hash }) => [name, hash]),
    );
    expect(read[0]).not.toHaveProperty("path");
  }
  for (const [name, type] of [
    ["main:a.txt", "blob"],
    ["v1", "tag"],
  ] as const) {
    await invalid(
      artifacts.getTree({ ...at, hash: await hash(name) }),
      `Invalid object requested. SHA must identify a commit or a tree. {hash} is a ${type}.`,
      "10100",
      422,
    );
  }
  await missing(
    artifacts.getTree({ ...at, hash: "a".repeat(40) }),
    "Tree not found",
  );
});

test("a blob returns its bytes and cache policy, and a tree hash is not found", async () => {
  const { at, hash } = await content();
  const blob = await artifacts.getBlob({
    ...at,
    hash: await hash("main:bytes.bin"),
  });
  expect([...blob.body]).toEqual([0, 1, 2]);
  expect(blob["content-type"]).toBe("application/octet-stream");
  expect(blob["cache-control"]).toBe(IMMUTABLE);
  await missing(
    artifacts.getBlob({ ...at, hash: await hash("main^{tree}") }),
    "Blob not found",
  );
});

test("file returns the bytes of a path at a branch, tag or commit", async () => {
  const { at, first, second } = await content();
  for (const [ref, expected] of [
    ["main", "two"],
    ["feat/x", "two"],
    ["v1", "two"],
    [second, "two"],
    [first, "one"],
  ] as const) {
    const file = await artifacts.getFile({ ...at, ref, path: "a.txt" });
    expect(text(file)).toBe(expected);
    expect(file["content-type"]).toBe("application/octet-stream");
    expect(file["cache-control"]).toBe("no-store");
  }
});

test("file returns the target path of a symbolic link", async () => {
  const { at } = await content();
  const link = await artifacts.getFile({ ...at, ref: "main", path: "link" });
  expect(text(link)).toBe("a.txt");
});

test("file and raw answer not found for a directory, a missing path and an unknown ref", async () => {
  const { at } = await content();
  for (const input of [
    { ...at, ref: "main", path: "d" },
    { ...at, ref: "main", path: "none" },
    { ...at, ref: "none", path: "a.txt" },
  ]) {
    await missing(artifacts.getFile(input), "File not found");
    await missing(artifacts.getRawFile(input), "File not found");
  }
});

test("file refuses a missing ref or path", async () => {
  const { at } = await newRepository();
  for (const input of [{ path: "a.txt" }, { ref: "main" }]) {
    await invalid(
      artifacts.getFile({ ...at, ...input } as never),
      "Invalid input: expected string, received undefined",
    );
  }
});

test("raw serves text types as plain text and other bytes as an octet stream, with a sandbox policy", async () => {
  const { at } = await content();
  for (const [path, type, body] of [
    ["page.html", "text/plain; charset=utf-8", "<p>page</p>"],
    ["data.json", "text/plain; charset=utf-8", '{"success":false}'],
    ["image.svg", "text/plain; charset=utf-8", "<svg/>"],
    ["code.js", "text/plain; charset=utf-8", "1"],
    ["bytes.bin", "application/octet-stream", "\0\x01\x02"],
  ] as const) {
    const raw = await artifacts.getRawFile({ ...at, ref: "main", path });
    expect(text(raw)).toBe(body);
    expect(raw).toMatchObject({
      "content-type": type,
      "content-security-policy": "default-src 'none'; sandbox",
      "cache-control": "no-store",
    });
  }
});

test("file and raw do not find a file by a full ref name", async () => {
  const { at } = await content();
  for (const ref of ["main", "refs/heads/main"]) {
    const input = { ...at, ref, path: "a.txt" };
    if (ref === "main") {
      expect(text(await artifacts.getFile(input))).toBe("two");
      expect(text(await artifacts.getRawFile(input))).toBe("two");
    } else {
      await missing(artifacts.getFile(input), "File not found");
      await missing(artifacts.getRawFile(input), "File not found");
    }
  }
});

test("raw takes paths and branch names that contain slashes", async () => {
  const { at } = await content();
  const raw = await artifacts.getRawFile({
    ...at,
    ref: "feat/x",
    path: "d/e/c.txt",
  });
  expect(text(raw)).toBe("c");
});
