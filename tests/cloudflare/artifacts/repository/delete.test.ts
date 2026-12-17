import { expect, test } from "vitest";
import {
  CloudflareAlreadyExistsError,
  CloudflareNotFoundError,
} from "../../../../blueprints/cloudflare/transport.ts";
import { workTree } from "../git.ts";
import {
  artifacts,
  expectError,
  failure,
  missing,
  newRepository,
  settle,
  until,
} from "../helpers.ts";

test("a deleted repository is gone at once, but its name is refused and the delete can be repeated until cleanup ends", async () => {
  const { at, created } = await newRepository();
  expect(await artifacts.deleteRepository(at)).toEqual({ id: created.id });
  // Cleanup can end within a second, so make these calls together.
  const [, list, refused, repeated] = await Promise.all([
    missing(artifacts.getRepository(at), "Repository not found"),
    artifacts.listRepositories(at),
    failure(artifacts.createRepository(at)),
    artifacts.deleteRepository(at),
  ]);
  expect(list.result).toEqual([]);
  expectError(refused, CloudflareAlreadyExistsError, {
    code: "10201",
    status: 409,
    message: "repo already exists: repo",
  });
  expect(repeated).toEqual({ id: created.id });

  const ended = await until(
    () => settle(artifacts.deleteRepository(at)),
    (r) => !r.ok,
  );
  expectError(!ended.ok && ended.error, CloudflareNotFoundError, {
    code: "10200",
    status: 404,
    message: "Repository not found",
  });
  await until(
    () => settle(artifacts.createRepository(at)),
    (r) => r.ok,
  );
});

test("a repository created again with the name of a deleted one has a new id and no content", async () => {
  const { at, created } = await newRepository();
  const git = await workTree();
  await git.commit("first", { "a.txt": "a" });
  expect(
    (await git.remote(created.token, "push", created.remote, "main")).ok,
  ).toBe(true);
  await artifacts.deleteRepository(at);
  const again = await until(
    () => settle(artifacts.createRepository(at)),
    (r) => r.ok,
  );
  expect(again.ok && again.body.id).not.toBe(created.id);
  expect((await artifacts.listRefs(at)).result.refs).toEqual([]);
  if (!again.ok) throw again.error;
  const use = (token: string) => git.remote(token, "ls-remote", created.remote);
  expect((await use(again.body.token)).ok).toBe(true);
  const refused = await use(created.token);
  expect(refused.ok).toBe(false);
  expect(refused.output).toContain("Invalid or expired token");
});
