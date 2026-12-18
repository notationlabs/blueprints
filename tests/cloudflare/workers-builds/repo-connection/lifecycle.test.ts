import { randomUUID } from "node:crypto";
import { expect, onTestFinished, test } from "vitest";
import {
  CloudflareInvalidInputError,
  CloudflareNotFoundError,
} from "../../../../blueprints/cloudflare/transport.ts";
import {
  account,
  builds,
  connected,
  expectError,
  failure,
  billable,
  cleaned,
  sleep,
  stopped,
  queuedBuild,
  gitRepository,
  settings,
} from "../helpers.ts";

test("an upsert refuses an Artifacts repository, even the one a configuration connected", async () => {
  const fixture = await connected();
  const { branch: _, ...repo } = gitRepository(fixture);
  for (const body of [repo, { ...repo, repo_id: "missing" }]) {
    expectError(
      await failure(
        builds.upsertRepoConnection({ ...account, ...body } as never),
      ),
      CloudflareInvalidInputError,
      {
        code: "12065",
        status: 400,
        message: "The Cloudflare Artifacts repository configuration is invalid",
      },
    );
  }
});

test("an upsert refuses a GitHub repository that the account's app installation can't reach", async () => {
  const error = await failure(
    builds.upsertRepoConnection({
      ...account,
      provider_type: "github",
      provider_account_id: "1",
      provider_account_name: "bp-wb-missing",
      repo_id: "1",
      repo_name: "bp-wb-missing",
    }),
  );
  expect(error).toBeInstanceOf(CloudflareNotFoundError);
  expect(error).toMatchObject({ code: "8000008", status: 404 });
});

test(
  "deleting a configuration's connection hides the configuration and its triggers, and deleting the configuration then removes its deploy hooks and cancels its queued build",
  billable,
  async () => {
    const fixture = await connected();
    const at = {
      ...account,
      repo_connection_uuid:
        fixture.trigger.repo_connection.repo_connection_uuid,
    };
    const hook = await builds.createDeployHook({
      ...account,
      script_name: fixture.script_tag,
      deploy_hook_name: "hook",
      branch: "main",
    });
    const hooks = () =>
      builds.listDeployHooks({ ...account, script_name: fixture.script_tag });
    const queued = await builds.createBuild({
      ...account,
      external_script_id: fixture.script_tag,
      branch: "main",
    });
    onTestFinished(async () => {
      await cleaned(() =>
        builds.cancelBuild({ ...account, build_uuid: queued.build_uuid }),
      );
    });
    expect(await builds.deleteRepoConnection(at)).toBe("ok");
    expect(
      await builds.listTriggers({
        ...account,
        external_script_id: fixture.script_tag,
      }),
    ).toEqual([]);
    expectError(
      await failure(
        builds.getWorkerBuildConfig({
          ...account,
          script_tag: fixture.script_tag,
        }),
      ),
      CloudflareNotFoundError,
      { code: "12040", status: 404 },
    );
    for (const repo_connection_uuid of [
      at.repo_connection_uuid,
      "00000000-0000-4000-8000-000000000000",
    ]) {
      expectError(
        await failure(
          builds.deleteRepoConnection({ ...account, repo_connection_uuid }),
        ),
        CloudflareNotFoundError,
        {
          code: "12022",
          status: 404,
          message:
            "No repo connection associated with that uuid was found for this account",
        },
      );
    }
    expect(await hooks()).toHaveLength(1);
    expectError(
      await failure(
        builds.triggerDeployHook({ deploy_hook_uuid: hook.deploy_hook_uuid }),
      ),
      CloudflareNotFoundError,
      { code: "12050", status: 404 },
    );
    await sleep(60_000);
    const build = { ...account, build_uuid: queued.build_uuid };
    const orphaned = {
      ...queuedBuild,
      trigger: {
        deleted_on: null,
        repo_connection: { grant_id: null, deleted_on: expect.any(String) },
      },
    };
    expect(await builds.getBuild(build)).toMatchObject(orphaned);
    const { result } = await builds.listBuilds({
      ...account,
      external_script_id: fixture.script_tag,
    });
    expect(result).toMatchObject([orphaned]);
    expect(
      await builds.deleteWorkerBuildConfig({
        ...account,
        script_tag: fixture.script_tag,
      }),
    ).toBe("ok");
    expect(await hooks()).toEqual([]);
    expect((await stopped(queued.build_uuid)).build_outcome).toBe("cancelled");
  },
);

test("the autofill can't read an Artifacts repository, and a GitHub repository it can't reach is not found", async () => {
  const fixture = await connected();
  expectError(
    await failure(
      builds.getConfigAutofill({
        ...account,
        provider_type: "cloudflare_artifacts",
        provider_account_id: fixture.namespace,
        repo_id: fixture.repo_id,
        branch: "main",
      } as never),
    ),
    CloudflareNotFoundError,
    {
      code: "12064",
      status: 404,
      message:
        "The Cloudflare Artifacts repository was not found or is not accessible",
    },
  );
  const error = await failure(
    builds.getConfigAutofill({
      ...account,
      provider_type: "github",
      provider_account_id: "1",
      repo_id: "1",
      branch: "main",
    }),
  );
  expect(error).toBeInstanceOf(CloudflareNotFoundError);
  // The same request got 12000 on one run and 8000008 an hour later.
  expect(error).toMatchObject({
    code: expect.stringMatching(/^(12000|8000008)$/),
    status: 404,
  });
});

test("Workers with the same Artifacts repository share its connection", async () => {
  const fixture = await connected();
  // Builds accepts a tag that no Worker has.
  const script_tag = randomUUID().replaceAll("-", "");
  onTestFinished(async () => {
    await cleaned(() =>
      builds.deleteWorkerBuildConfig({ ...account, script_tag }),
    );
  });
  await builds.createWorkerBuildConfig({
    ...account,
    script_tag,
    git_repository: gitRepository(fixture),
    production_settings: settings(fixture.token.build_token_uuid),
    previews_enabled: false,
    previews_base_config: settings(fixture.token.build_token_uuid),
  });
  const [trigger] = await builds.listTriggers({
    ...account,
    external_script_id: script_tag,
  });
  expect(trigger!.repo_connection.repo_connection_uuid).toBe(
    fixture.trigger.repo_connection.repo_connection_uuid,
  );
});
