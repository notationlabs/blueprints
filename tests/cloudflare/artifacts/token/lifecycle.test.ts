import { expect, test } from "vitest";
import { workTree } from "../git.ts";
import {
  artifacts,
  expectLeftOut,
  missing,
  newRepository,
  reserveNamespace,
  settle,
  sleep,
  until,
} from "../helpers.ts";

const id = expect.stringMatching(/^[0-9a-z]{16}$/);
const DAY = 86_400_000;

test("a token created with only a repository has write scope for a day, and the list omits its secret and repository", async () => {
  const { at } = await newRepository();
  const before = Date.now();
  const token = await artifacts.createToken({ ...at, repo: at.name });
  expect(token).toEqual({
    id,
    scope: "write",
    plaintext: expect.stringMatching(/^art_v2_x_[0-9a-f]{40}\?expires=\d+$/),
    expires_at: expect.any(String),
  });
  const lifetime = Date.parse(token.expires_at) - before;
  expect(Math.abs(lifetime - DAY)).toBeLessThan(60_000);

  const list = await artifacts.listTokens(at);
  const listed = list.result.find((t) => t.id === token.id);
  expect(listed).toEqual({
    id: token.id,
    scope: "write",
    state: "active",
    created_at: expect.any(String),
    expires_at: token.expires_at,
  });
  expect(JSON.stringify(list)).not.toContain(token.plaintext.split("?")[0]);
  const deleted = await until(
    () => settle(artifacts.deleteToken({ ...at, id: token.id })),
    (r) => r.ok,
  );
  expectLeftOut(
    { create: token, list, deleted },
    { account_id: at.account_id, namespace: at.namespace, repo: at.name },
  );
});

test("a create sets the scope and lifetime, and accepts 60 seconds and one year", async () => {
  const { at } = await newRepository();
  for (const ttl of [60, 31_536_000]) {
    const before = Date.now();
    const token = await artifacts.createToken({
      ...at,
      repo: at.name,
      scope: "read",
      ttl,
    });
    expect(token.scope).toBe("read");
    const lifetime = Date.parse(token.expires_at) - before;
    expect(Math.abs(lifetime - ttl * 1000)).toBeLessThan(30_000);
    const list = await artifacts.listTokens(at);
    const deleted = await until(
      () => settle(artifacts.deleteToken({ ...at, id: token.id })),
      (r) => r.ok,
    );
    expectLeftOut({ token, list, deleted }, { ttl: undefined }, [ttl]);
  }
});

test("creates with the same or different input make separate tokens", async () => {
  const { at } = await newRepository();
  const input = { ...at, repo: at.name, scope: "read", ttl: 3600 } as const;
  const first = await artifacts.createToken(input);
  const second = await artifacts.createToken(input);
  expect(second.id).not.toBe(first.id);
  expect(second.plaintext).not.toBe(first.plaintext);
  const third = await artifacts.createToken({ ...input, scope: "write" });
  const { result } = await artifacts.listTokens(at);
  expect(result.map((t) => t.id)).toEqual(
    expect.arrayContaining([first.id, second.id, third.id]),
  );
});

test("a revoked token moves from the active to the revoked list, and can be revoked again", async () => {
  const { at } = await newRepository();
  const list = { ...at, repo: at.name };
  const token = await artifacts.createToken(list);
  // A new token's ID can be unknown to the delete for about a second.
  await until(
    () => settle(artifacts.deleteToken({ ...at, id: token.id })),
    (r) => r.ok,
  );
  const ids = async (state?: "revoked" | "all" | "expired") =>
    (await artifacts.listTokens({ ...at, state })).result.map(
      (t) => `${t.id} ${t.state}`,
    );
  const revoked = `${token.id} revoked`;
  expect(await ids("revoked")).toEqual([revoked]);
  expect(await ids("all")).toContain(revoked);
  expect((await ids()).join()).not.toContain(token.id);
  expect(await ids("expired")).toEqual([]);
  expect(await artifacts.deleteToken({ ...at, id: token.id })).toEqual({
    id: token.id,
  });
  expect(await ids("revoked")).toEqual([revoked]);
});

test("the initial token of a created, forked or imported repository is in the list, expires after a day and can be revoked", async () => {
  const before = Date.now();
  const { at, created } = await newRepository();
  const forked = await artifacts.forkRepository({
    ...at,
    source_name: at.name,
    name: "forked",
  });
  const imported = await artifacts.importRepository({
    ...at,
    name: "imported",
    url: "https://github.com/octocat/Hello-World",
    depth: 1,
  });
  const git = await workTree();
  for (const { name, token, remote } of [created, forked, imported]) {
    const use = () => git.remote(token, "ls-remote", remote);
    expect((await use()).ok).toBe(true);
    const { result } = await artifacts.listTokens({ ...at, name });
    expect(result).toEqual([expect.objectContaining({ id, scope: "write" })]);
    const expires = Date.parse(result[0]!.expires_at);
    expect(Math.abs(expires - before - DAY)).toBeLessThan(120_000);
    const suffix = Number(token.split("?expires=")[1]);
    expect(Math.abs(expires / 1000 - suffix)).toBeLessThanOrEqual(1);
    await until(
      () => settle(artifacts.deleteToken({ ...at, id: result[0]!.id })),
      (r) => r.ok,
    );
    await until(
      use,
      (r) => !r.ok && r.output.includes("Invalid or expired token"),
    );
  }
});

test("a delete in another namespace does not find the token and leaves it working", async () => {
  const { at, created } = await newRepository();
  const other = await newRepository();
  const token = await artifacts.createToken({ ...at, repo: at.name });
  // A new token's ID can be unknown to every delete for about a second.
  await sleep(10_000);
  await missing(
    artifacts.deleteToken({ ...other.at, id: token.id }),
    "Token not found",
  );
  const git = await workTree();
  const used = await git.remote(token.plaintext, "ls-remote", created.remote);
  expect(used.ok).toBe(true);
  await until(
    () => settle(artifacts.deleteToken({ ...at, id: token.id })),
    (r) => r.ok,
  );
});

test("the list returns the newest token first and pages by number", async () => {
  const { at } = await newRepository();
  const list = { ...at, repo: at.name };
  const second = await artifacts.createToken(list);
  const third = await artifacts.createToken(list);
  const { result, result_info } = await artifacts.listTokens(at);
  expect(result.map((t) => t.id).slice(0, 2)).toEqual([third.id, second.id]);
  expect(result_info).toEqual({
    page: 1,
    per_page: 30,
    total_pages: 1,
    count: 3,
    total_count: 3,
  });
  const page = await artifacts.listTokens({ ...at, page: 2, per_page: 2 });
  expect(page.result).toEqual([result[2]]);
  expect(page.result_info).toEqual({
    page: 2,
    per_page: 2,
    total_pages: 2,
    count: 1,
    total_count: 3,
  });
  expect((await artifacts.listTokens({ ...at, page: 9 })).result).toEqual([]);
});

test("after a repository is deleted its tokens cannot be listed, stop working and are removed by the cleanup", async () => {
  const { at, created } = await newRepository();
  const kept = await artifacts.createRepository({ ...at, name: "kept" });
  const token = await artifacts.createToken({ ...at, repo: at.name });
  const git = await workTree();
  // This token is never revoked, so only the deletion can stop it.
  const use = () => git.remote(created.token, "ls-remote", created.remote);
  expect((await use()).ok).toBe(true);
  await artifacts.deleteRepository(at);
  await missing(artifacts.listTokens(at), "Repository not found");
  const refused = await until(use, (r) => !r.ok);
  expect(refused.output).toContain("Invalid or expired token");
  expect((await git.remote(kept.token, "ls-remote", kept.remote)).ok).toBe(
    true,
  );
  const gone = await until(
    () => settle(artifacts.deleteToken({ ...at, id: token.id })),
    (r) => !r.ok,
  );
  await missing(
    gone.ok ? Promise.resolve() : Promise.reject(gone.error),
    "Token not found",
  );
});

test.each([
  ["eu", "e"],
  ["us", "u"],
  ["fedramp", "f"],
] as const)(
  "a token of a namespace in jurisdiction %s has the route code %s",
  async (jurisdiction, route) => {
    const at = reserveNamespace();
    await artifacts.createNamespace({ ...at, jurisdiction });
    const created = await artifacts.createRepository({ ...at, name: "repo" });
    const token = await artifacts.createToken({ ...at, repo: "repo" });
    for (const secret of [created.token, token.plaintext]) {
      expect(secret.startsWith(`art_v2_${route}_`)).toBe(true);
    }
  },
);

test("twenty tokens can each be revoked as soon as they are created", async () => {
  const { at } = await newRepository();
  await Promise.all(
    Array.from({ length: 20 }, async () => {
      const { id } = await artifacts.createToken({ ...at, repo: at.name });
      expect(await artifacts.deleteToken({ ...at, id })).toEqual({ id });
    }),
  );
});
