import { expect, test } from "vitest";
import { CloudflareAlreadyExistsError } from "../../../../blueprints/cloudflare/transport.ts";
import {
  accountId,
  artifacts,
  expectError,
  expectLeftOut,
  failure,
  newRepository,
} from "../helpers.ts";

test("a repository created with only a name has the documented defaults, and the read and list omit the token", async () => {
  const { at, created } = await newRepository();
  const shared = {
    id: expect.stringMatching(/^[0-9a-z]{16}$/),
    name: "repo",
    description: null,
    default_branch: "main",
    remote: `https://${accountId}.artifacts.cloudflare.net/git/${at.namespace}/repo.git`,
  };
  expect(created).toEqual({
    ...shared,
    token: expect.stringMatching(/^art_v2_x_[0-9a-f]{40}\?expires=\d+$/),
  });
  const read = await artifacts.getRepository(at);
  expect(read).toEqual({
    ...shared,
    id: created.id,
    read_only: false,
    source: null,
    created_at: expect.any(String),
    updated_at: expect.any(String),
    last_push_at: null,
  });
  const list = await artifacts.listRepositories(at);
  expect(list.result).toEqual([{ ...read, status: "ready" }]);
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
  const deleted = await artifacts.deleteRepository(at);
  expectLeftOut(
    { created, read, list, forked, imported, deleted },
    { account_id: at.account_id, namespace: at.namespace },
  );
});

test("a create stores the description, default branch and read_only flag", async () => {
  const options = {
    description: "A description",
    default_branch: "release/1.x",
    read_only: true,
  };
  const { at, created } = await newRepository(options);
  expect(created).toMatchObject({
    description: "A description",
    default_branch: "release/1.x",
  });
  expect(await artifacts.getRepository(at)).toMatchObject(options);
  const { result } = await artifacts.listRefs(at);
  expect(result.head).toEqual({ target: "refs/heads/release/1.x", hash: null });
});

test("another create of an existing name is refused with the same or different settings, and changes nothing", async () => {
  const { at } = await newRepository({ description: "first" });
  const before = await artifacts.getRepository(at);
  for (const options of [
    { description: "first" },
    { description: "second", default_branch: "other", read_only: true },
  ]) {
    expectError(
      await failure(artifacts.createRepository({ ...at, ...options })),
      CloudflareAlreadyExistsError,
      { code: "10201", status: 409, message: "repo already exists: repo" },
    );
  }
  expect(await artifacts.getRepository(at)).toEqual(before);
});
