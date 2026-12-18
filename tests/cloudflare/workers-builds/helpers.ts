import { randomBytes } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import { onTestFinished } from "vitest";
import { Artifacts } from "../../../blueprints/cloudflare/artifacts.ts";
import { Workers } from "../../../blueprints/cloudflare/workers.ts";
import { WorkersBuilds } from "../../../blueprints/cloudflare/workers-builds.ts";
import {
  call,
  CloudflareNotFoundError,
} from "../../../blueprints/cloudflare/transport.ts";
import { workTree } from "../artifacts/git.ts";
import { accountId, failure } from "../helpers.ts";

export { expectError } from "../../helpers.ts";
export { accountId, failure, sleep };
export const account = { account_id: accountId };
// Gate tests that run builds, which use the account's build minutes.
export const billable = { tags: ["cost"] };

// The Builds API acts for a user, so it refuses the account-owned token that
// the other Cloudflare tests use.
export const userToken = process.env.CLOUDFLARE_USER_API_TOKEN!;
export const disposableToken = process.env.CLOUDFLARE_DISPOSABLE_BUILD_TOKEN!;
export const builds = new WorkersBuilds({ token: userToken });
const artifacts = new Artifacts();
const workers = new Workers();

/**
 * Makes each deletion in turn, also after one fails, and then throws the
 * failures. A target that is already gone is not a failure.
 */
export async function cleaned(...deletions: (() => Promise<unknown>)[]) {
  const failures: unknown[] = [];
  for (const deletion of deletions) {
    try {
      await deletion();
    } catch (error) {
      if ((error as { status?: number }).status !== 404) failures.push(error);
    }
  }
  if (failures.length > 0) throw new AggregateError(failures, "cleanup failed");
}

/** What a build has while it is queued. */
export const queuedBuild = {
  status: "queued",
  build_outcome: null,
  initializing_on: null,
  running_on: null,
  stopped_on: null,
  pull_request: null,
  deploy_hook: null,
  trigger: {
    deleted_on: null,
    repo_connection: { grant_id: null, deleted_on: null },
  },
};

/** Branch names that are shorter or longer than 1 to 256 characters. */
export const badBranches = ["", "b".repeat(257)];
export const longestBranch = "b".repeat(256);

export const uniqueName = (label: string) =>
  `bp-wb-${label}-${randomBytes(4).toString("hex")}`;

/** The ID of a user-owned API token, which only the token itself can read. */
export async function tokenId(token: string) {
  const answer = await call<{ result: { id: string } }>(
    "GET /user/tokens/verify",
    {},
    { token },
  );
  return answer.result.id;
}

/**
 * Calls `read` every 2 seconds until `done` accepts its result, and returns
 * that result. Fails after `timeout` milliseconds.
 */
export async function until<T>(
  read: () => Promise<T>,
  done: (value: T) => boolean,
  timeout = 180_000,
) {
  const end = Date.now() + timeout;
  for (;;) {
    const value = await read();
    if (done(value)) return value;
    if (Date.now() > end) {
      throw new Error(`timed out, last result: ${JSON.stringify(value)}`);
    }
    await sleep(2000);
  }
}

/** Waits until the build has stopped and returns its last read. */
export const stopped = (build_uuid: string, timeout?: number) =>
  until(
    () => builds.getBuild({ ...account, build_uuid }),
    (build) => build.status === "stopped",
    timeout,
  );

/**
 * Registers a user-owned API token as a build token, which is deleted when the
 * test ends. Deleting the registration leaves the API token active.
 */
export async function buildToken(secret = userToken) {
  const created = await builds.createBuildToken({
    ...account,
    build_token_name: uniqueName("token"),
    build_token_secret: secret,
    cloudflare_token_id: await tokenId(secret),
  });
  onTestFinished(async () => {
    await cleaned(() =>
      builds.deleteBuildToken({
        ...account,
        build_token_uuid: created.build_token_uuid,
      }),
    );
  });
  return created;
}

/** The files of a Worker that `wrangler deploy` and `wrangler preview` accept. */
export const project = (worker: string, text = "v1") => ({
  "index.js": `export default { fetch() { return new Response(${JSON.stringify(text)}) } }\n`,
  "wrangler.jsonc": JSON.stringify({
    name: worker,
    main: "index.js",
    compatibility_date: "2025-08-06",
    previews: {},
  }),
  "package.json": JSON.stringify({
    name: "app",
    private: true,
    devDependencies: { wrangler: "^4" },
  }),
});

/**
 * A Worker and an Artifacts repository with the Worker's code on `main`, all
 * deleted when the test ends. `push` commits files to a branch of the
 * repository and returns the commit.
 */
export async function source() {
  const worker = uniqueName("w");
  const namespace = worker;
  const repository = await artifacts.createRepository({
    ...account,
    namespace,
    name: "app",
  });
  onTestFinished(async () => {
    await cleaned(
      () => artifacts.deleteRepository({ ...account, namespace, name: "app" }),
      () => artifacts.deleteNamespace({ ...account, namespace }),
    );
  });
  const created = await workers.createWorker({ ...account, name: worker });
  const script_tag = created.id;
  onTestFinished(async () => {
    await cleaned(
      () => builds.deleteWorkerBuildConfig({ ...account, script_tag }),
      () =>
        workers.deleteWorker({
          ...account,
          worker_id: script_tag,
          force: true,
        }),
    );
  });
  const git = await workTree();
  async function push(
    branch = "main",
    files: Record<string, string> = project(worker),
    message = "commit",
  ) {
    const commit = await git.commit(message, files);
    const pushed = await git.remote(
      repository.token,
      "push",
      "--force",
      repository.remote,
      `HEAD:refs/heads/${branch}`,
    );
    if (!pushed.ok) throw new Error(`push failed: ${pushed.output}`);
    return commit;
  }
  async function deleteBranch(branch: string) {
    const deleted = await git.remote(
      repository.token,
      "push",
      repository.remote,
      `:refs/heads/${branch}`,
    );
    if (!deleted.ok) throw new Error(`push failed: ${deleted.output}`);
  }
  await push();
  return {
    worker,
    script_tag,
    namespace,
    repo_id: repository.id,
    repo_name: "app",
    push,
    deleteBranch,
  };
}

export type Source = Awaited<ReturnType<typeof source>>;

/** The repository of `source` as `createWorkerBuildConfig` takes it. */
export const gitRepository = (from: Source, branch = "main") => ({
  provider_type: "cloudflare_artifacts" as const,
  provider_account_id: from.namespace,
  provider_account_name: from.namespace,
  repo_id: from.repo_id,
  repo_name: from.repo_name,
  branch,
});

/** Build settings that deploy the Worker of `source`. */
export const settings = (build_token_uuid: string) => ({
  build_command: "",
  deploy_command: "npx wrangler deploy",
  build_token_uuid,
});

/**
 * A Worker connected to its repository with Previews off. The configuration
 * is deleted when the test ends.
 */
export async function connected() {
  const from = await source();
  const token = await buildToken();
  const config = await builds.createWorkerBuildConfig({
    ...account,
    script_tag: from.script_tag,
    git_repository: gitRepository(from),
    production_settings: settings(token.build_token_uuid),
    previews_enabled: false,
    previews_base_config: settings(token.build_token_uuid),
  });
  const [trigger] = await builds.listTriggers({
    ...account,
    external_script_id: from.script_tag,
  });
  return { ...from, token, config, trigger: trigger! };
}

/** Waits for the build that a push of the commit started, and returns it. */
export const buildOf = async (external_script_id: string, commit: string) => {
  const read = async () =>
    (await builds.listBuilds({ ...account, external_script_id })).result.find(
      (b) => b.build_trigger_metadata.commit_hash === commit,
    );
  return (await until(read, (build) => build !== undefined))!;
};

/** The answer to a request body that the API model doesn't allow. */
export const invalidBody = {
  code: "12002",
  status: 400,
  message: "Invalid request body",
};

/** Whether a call failed because what it names doesn't exist. */
export const notFound = async (promise: Promise<unknown>) =>
  (await failure(promise)) instanceof CloudflareNotFoundError;
