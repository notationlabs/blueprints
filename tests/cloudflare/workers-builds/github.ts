import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { onTestFinished } from "vitest";
import { Workers } from "../../../blueprints/cloudflare/workers.ts";
import { workTree } from "../artifacts/git.ts";
import {
  account,
  builds,
  buildToken,
  cleaned,
  project,
  settings,
  sleep,
  uniqueName,
} from "./helpers.ts";

/**
 * A GitHub repository, as `owner/name`, that the Cloudflare Workers & Pages app
 * can access. The tests push branches to it, open pull requests and delete its
 * connection, which disconnects every Worker that builds from it. So no other
 * Worker may use it, and neither may two runs of these tests at once.
 */
export const fixture = process.env.CLOUDFLARE_TEST_GITHUB_REPO;

const workers = new Workers();
const run = promisify(execFile);

/** Runs the GitHub CLI and returns what it prints. */
export const gh = async (...args: string[]) =>
  (await run("gh", args)).stdout.trim();

/** The repository as `upsertRepoConnection` takes it. */
export async function githubRepository() {
  const repo = JSON.parse(await gh("api", `repos/${fixture}`));
  return {
    provider_type: "github" as const,
    provider_account_id: String(repo.owner.id),
    provider_account_name: repo.owner.login as string,
    repo_id: String(repo.id),
    repo_name: repo.name as string,
  };
}

/**
 * A local repository whose `push` commits files to a branch of the GitHub
 * repository and returns the commit. The branches are deleted when the test
 * ends, which closes their pull requests.
 */
export async function branches() {
  const git = await workTree();
  const pushed = new Set<string>();
  const remove = (branch: string) =>
    gh("api", "-X", "DELETE", `repos/${fixture}/git/refs/heads/${branch}`);
  onTestFinished(async () => {
    await cleaned(...[...pushed].map((branch) => () => remove(branch)));
  });
  const login = Buffer.from(
    `x-access-token:${await gh("auth", "token")}`,
  ).toString("base64");
  return {
    async push(branch: string, files: Record<string, string>) {
      const commit = await git.commit(`change ${Object.keys(files)[0]}`, files);
      for (let attempt = 1; ; attempt++) {
        const { ok, output } = await git.authorized(
          `Basic ${login}`,
          "push",
          `https://github.com/${fixture}.git`,
          `HEAD:refs/heads/${branch}`,
        );
        if (ok) break;
        // GitHub sometimes answers a push with an internal server error.
        if (attempt === 4) throw new Error(`push failed: ${output}`);
        await sleep(10_000);
      }
      pushed.add(branch);
      return commit;
    },
    async remove(branch: string) {
      await remove(branch);
      pushed.delete(branch);
    },
  };
}

/**
 * A Worker whose production branch is a new branch of the GitHub repository,
 * with the Worker's code on it. All are deleted when the test ends.
 */
export async function githubWorker({ previews_enabled = false } = {}) {
  const worker = uniqueName("w");
  const { push, remove } = await branches();
  const { id: script_tag } = await workers.createWorker({
    ...account,
    name: worker,
  });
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
  await push(worker, project(worker));
  const token = await buildToken();
  await builds.createWorkerBuildConfig({
    ...account,
    script_tag,
    git_repository: { ...(await githubRepository()), branch: worker },
    production_settings: settings(token.build_token_uuid),
    previews_enabled,
    previews_base_config: {
      ...settings(token.build_token_uuid),
      deploy_command: "npx wrangler preview",
    },
  });
  const [trigger] = await builds.listTriggers({
    ...account,
    external_script_id: script_tag,
  });
  return { script_tag, branch: worker, token, trigger: trigger!, push, remove };
}
