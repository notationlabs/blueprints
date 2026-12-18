import { expect, test } from "vitest";
import { CloudflareInvalidInputError } from "../../../../blueprints/cloudflare/transport.ts";
import {
  account,
  builds,
  connected,
  expectError,
  failure,
} from "../helpers.ts";

const legacyTrigger = (fixture: Awaited<ReturnType<typeof connected>>) =>
  builds.createTrigger({
    ...account,
    trigger_name: "branches",
    external_script_id: fixture.script_tag,
    repo_connection_uuid: fixture.trigger.repo_connection.repo_connection_uuid,
    build_token_uuid: fixture.token.build_token_uuid,
    build_command: "",
    deploy_command: "npx wrangler versions upload",
    root_directory: "/",
    branch_includes: ["*"],
    branch_excludes: ["main"],
    path_includes: ["*"],
    path_excludes: [],
  });

test("a legacy non-production trigger is the Previews base config until a migration, which can't run twice", async () => {
  const fixture = await connected();
  const at = { ...account, script_tag: fixture.script_tag };
  const legacy = await legacyTrigger(fixture);
  const config = await builds.getWorkerBuildConfig(at);
  expect(config.previews_enabled).toBe(false);
  expect(config.previews_base_config).toEqual({
    build_command: "",
    deploy_command: "npx wrangler versions upload",
    proposed_deploy_command: "npx wrangler preview",
    root_directory: "/",
    build_caching_enabled: false,
    path_includes: ["*"],
    path_excludes: [],
    build_token_uuid: fixture.token.build_token_uuid,
    environment_variables: {},
  });

  const migrated = await builds.migrateWorkerToPreviews(at);
  expect(migrated.previews_enabled).toBe(true);
  expect(migrated.previews_base_config).toEqual({
    ...config.previews_base_config,
    deploy_command: "npx wrangler preview",
    proposed_deploy_command: undefined,
  });
  const triggers = await builds.listTriggers({
    ...account,
    external_script_id: fixture.script_tag,
  });
  expect(triggers.map((t) => t.trigger_uuid)).toEqual([
    fixture.trigger.trigger_uuid,
  ]);
  expect(triggers.map((t) => t.trigger_uuid)).not.toContain(
    legacy.trigger_uuid,
  );
  expectError(
    await failure(builds.migrateWorkerToPreviews(at)),
    CloudflareInvalidInputError,
    {
      code: "12046",
      status: 400,
      message: "No non-production trigger found to migrate",
    },
  );
});

test("a migration can set the deploy command of the Previews", async () => {
  const fixture = await connected();
  await legacyTrigger(fixture);
  const deploy_command = "npx wrangler preview --env staging";
  const migrated = await builds.migrateWorkerToPreviews({
    ...account,
    script_tag: fixture.script_tag,
    deploy_command,
  });
  expect(migrated).toMatchObject({
    previews_enabled: true,
    previews_base_config: { deploy_command },
  });
});
