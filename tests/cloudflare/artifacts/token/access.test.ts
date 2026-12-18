import { expect, test } from "vitest";
import { Artifacts } from "../../../../blueprints/cloudflare/artifacts.ts";
import { CloudflarePermissionError } from "../../../../blueprints/cloudflare/transport.ts";
import { workTree } from "../git.ts";
import {
  artifacts,
  expectError,
  failure,
  newRepository,
  settle,
  until,
} from "../helpers.ts";

test("a read token can fetch but not push, and a write token can do both", async () => {
  const { at, created } = await newRepository();
  const git = await workTree();
  const head = await git.commit("first", { "a.txt": "a" });
  const [read, write] = [
    await artifacts.createToken({ ...at, repo: at.name, scope: "read" }),
    await artifacts.createToken({ ...at, repo: at.name, scope: "write" }),
  ];
  const push = (token: string) =>
    git.remote(token, "push", created.remote, "main");

  const refused = await push(read.plaintext);
  expect(refused.ok).toBe(false);
  expect(refused.output).toContain("Insufficient permissions");
  expect((await artifacts.listRefs(at)).result.refs).toEqual([]);

  expect((await push(write.plaintext)).ok).toBe(true);
  for (const token of [read, write]) {
    const clone = await workTree();
    const fetch = await clone.remote(
      token.plaintext,
      "fetch",
      created.remote,
      "main",
    );
    expect(fetch.ok).toBe(true);
    expect(await clone.git("show", `${head}:a.txt`)).toBe("a");
  }
});

test("a token works for only its own repository and not for the REST API", async () => {
  const { at, created } = await newRepository();
  const other = await artifacts.createRepository({ ...at, name: "other" });
  const git = await workTree();
  expect(
    (await git.remote(created.token, "ls-remote", created.remote)).ok,
  ).toBe(true);
  const refused = await git.remote(created.token, "ls-remote", other.remote);
  expect(refused.ok).toBe(false);
  expect(refused.output).toContain("Invalid or expired token");
  expectError(
    await failure(new Artifacts({ token: created.token }).getRepository(at)),
    CloudflarePermissionError,
    { code: "10000", status: 401, message: "Authentication error" },
  );
});

test("Git accepts the token without its expiry as a password", async () => {
  const { created } = await newRepository();
  const git = await workTree();
  const use = (password: string) =>
    git.authorized(
      `Basic ${Buffer.from(`anyone:${password}`).toString("base64")}`,
      "ls-remote",
      created.remote,
    );
  expect((await use(created.token.split("?")[0]!)).ok).toBe(true);
  expect((await use(`art_v2_x_${"0".repeat(40)}`)).ok).toBe(false);
});

test("Git refuses a revoked token", async () => {
  const { at, created } = await newRepository();
  const token = await artifacts.createToken({ ...at, repo: at.name });
  const git = await workTree();
  const use = () => git.remote(token.plaintext, "ls-remote", created.remote);
  expect((await use()).ok).toBe(true);
  await until(
    () => settle(artifacts.deleteToken({ ...at, id: token.id })),
    (r) => r.ok,
  );
  const refused = await until(use, (r) => !r.ok);
  expect(refused.output).toContain("Invalid or expired token");
  // The initial token still works, so the refusal is about this token.
  expect(
    (await git.remote(created.token, "ls-remote", created.remote)).ok,
  ).toBe(true);
});
