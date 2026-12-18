import { expect, onTestFinished, test } from "vitest";
import { CloudflareNotFoundError } from "../../../../blueprints/cloudflare/transport.ts";
import {
  account,
  builds,
  cleaned,
  expectError,
  failure,
  uniqueName,
} from "../helpers.ts";
import {
  branches,
  fixture,
  githubRepository,
  githubWorker,
} from "../github.ts";

test.skipIf(!fixture)(
  "a repeat upsert of a GitHub repository returns the same connection, Workers share it, and deleting it disconnects each of them",
  async () => {
    const repository = { ...account, ...(await githubRepository()) };
    const connections = new Set<string>();
    const remove = async (repo_connection_uuid: string) => {
      const answer = await builds.deleteRepoConnection({
        ...account,
        repo_connection_uuid,
      });
      connections.delete(repo_connection_uuid);
      return answer;
    };
    onTestFinished(() =>
      cleaned(...[...connections].map((uuid) => () => remove(uuid))),
    );
    const upsert = async () => {
      const connection = await builds.upsertRepoConnection(repository);
      connections.add(connection.repo_connection_uuid);
      return connection;
    };
    const first = await upsert();
    const { account_id: _, ...sent } = repository;
    expect(first).toEqual({
      ...sent,
      repo_connection_uuid: expect.any(String),
      created_on: expect.any(String),
      modified_on: expect.any(String),
      deleted_on: null,
    });
    const both = [await githubWorker(), await githubWorker()];
    for (const { trigger } of both) {
      expect(trigger.repo_connection).toMatchObject({
        repo_connection_uuid: first.repo_connection_uuid,
        grant_id: null,
      });
    }
    const repeated = await upsert();
    expect(repeated).toEqual({ ...first, modified_on: expect.any(String) });
    expect(Date.parse(repeated.modified_on)).toBeGreaterThan(
      Date.parse(first.modified_on),
    );
    expect(await remove(first.repo_connection_uuid)).toBe("ok");
    for (const { script_tag } of both) {
      expectError(
        await failure(builds.getWorkerBuildConfig({ ...account, script_tag })),
        CloudflareNotFoundError,
        { code: "12040", status: 404 },
      );
    }
    const next = await upsert();
    expect(next.repo_connection_uuid).not.toBe(first.repo_connection_uuid);
  },
);

test.skipIf(!fixture)(
  "the autofill reads the Wrangler configuration and package scripts of a GitHub branch and directory, and is not found without either",
  async () => {
    const { push } = await branches();
    const branch = uniqueName("autofill");
    const { provider_type, provider_account_id, repo_id } =
      await githubRepository();
    const autofill = (root_directory?: string, from = branch) =>
      builds.getConfigAutofill({
        ...account,
        provider_type,
        provider_account_id,
        repo_id,
        branch: from,
        root_directory,
      });
    await push(branch, {
      "package.json": JSON.stringify({ name: "app" }),
      "app/wrangler.jsonc": JSON.stringify({
        name: "one",
        env: { staging: { name: "named" }, other: {} },
      }),
    });
    for (const request of [
      () => autofill(),
      () =>
        builds.getConfigAutofill({
          ...account,
          provider_type,
          provider_account_id,
          repo_id: "1",
          branch,
        }),
      () => autofill("missing"),
      () => autofill("app", `${branch}-missing`),
    ]) {
      expectError(await failure(request()), CloudflareNotFoundError, {
        code: "12000",
        status: 404,
        message: "Not found",
      });
    }
    const suggested = {
      config_file: "app/wrangler.jsonc",
      default_worker_name: "one",
      deploy_tool: "wrangler",
      env_worker_names: { staging: "named", other: "one-other" },
      package_manager: "npm",
      scripts: null,
    };
    expect(await autofill("app")).toEqual(suggested);
    await push(branch, {
      "package.json": JSON.stringify({ scripts: { build: "echo" } }),
    });
    expect(await autofill()).toEqual({
      config_file: null,
      default_worker_name: null,
      deploy_tool: null,
      env_worker_names: null,
      package_manager: "npm",
      scripts: { build: "echo" },
    });
    const unnamed = {
      config_file: null,
      default_worker_name: null,
      deploy_tool: "wrangler",
      env_worker_names: null,
      package_manager: "npm",
      scripts: null,
    };
    await push(branch, { "unnamed/wrangler.jsonc": "{}" });
    expect(await autofill("unnamed")).toEqual(unnamed);
    await push(branch, {
      "pnpm-lock.yaml": "",
      "wrangler.toml": 'name = "two"\n',
    });
    expect(await autofill()).toEqual({
      ...suggested,
      config_file: "wrangler.toml",
      default_worker_name: "two",
      env_worker_names: {},
      package_manager: "pnpm",
      scripts: { build: "echo" },
    });
  },
);
