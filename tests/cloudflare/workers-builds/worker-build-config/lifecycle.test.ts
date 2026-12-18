import { randomUUID } from "node:crypto";
import { Workers } from "../../../../blueprints/cloudflare/workers.ts";
import { expect, onTestFinished, test } from "vitest";
import {
  call,
  CloudflareAlreadyExistsError,
  CloudflareInvalidInputError,
  CloudflareNotFoundError,
  CloudflarePermissionError,
} from "../../../../blueprints/cloudflare/transport.ts";
import {
  account,
  builds,
  buildToken,
  connected,
  disposableToken,
  expectError,
  failure,
  gitRepository,
  invalidBody,
  badBranches,
  buildOf,
  longestBranch,
  sleep,
  settings,
  cleaned,
  source,
  stopped,
  until,
  billable,
  userToken,
} from "../helpers.ts";

const workers = new Workers();

test("a create answers with defaults, makes a production trigger and a repository connection, and starts no build", async () => {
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
  const production = {
    build_command: "",
    deploy_command: "npx wrangler deploy",
    root_directory: "/",
    build_caching_enabled: true,
    path_includes: ["*"],
    path_excludes: [],
    build_token_uuid: token.build_token_uuid,
    environment_variables: {},
  };
  expect(config).toEqual({
    script_tag: from.script_tag,
    git_repository: { ...gitRepository(from), grant_id: null },
    production_settings: production,
    auto_build_enabled: true,
    previews_enabled: false,
  });
  expect(
    await builds.getWorkerBuildConfig({
      ...account,
      script_tag: from.script_tag,
    }),
  ).toEqual(config);

  const triggers = await builds.listTriggers({
    ...account,
    external_script_id: from.script_tag,
  });
  expect(triggers).toEqual([
    {
      trigger_uuid: expect.any(String),
      external_script_id: from.script_tag,
      trigger_name: from.script_tag,
      build_token_name: token.build_token_name,
      branch_includes: ["main"],
      branch_excludes: [],
      ...production,
      environment_variables: undefined,
      created_on: expect.any(String),
      modified_on: expect.any(String),
      deleted_on: null,
      repo_connection: {
        repo_connection_uuid: expect.any(String),
        ...gitRepository(from),
        branch: undefined,
        grant_id: null,
        created_on: expect.any(String),
        modified_on: expect.any(String),
        deleted_on: null,
      },
    },
  ]);
  const { result } = await builds.listBuilds({
    ...account,
    external_script_id: from.script_tag,
  });
  expect(result).toEqual([]);
});

test("a second create for the same Worker is refused", async () => {
  const fixture = await connected();
  expectError(
    await failure(
      builds.createWorkerBuildConfig({
        ...account,
        script_tag: fixture.script_tag,
        git_repository: gitRepository(fixture),
        production_settings: settings(fixture.token.build_token_uuid),
        previews_enabled: false,
        previews_base_config: settings(fixture.token.build_token_uuid),
      }),
    ),
    CloudflareAlreadyExistsError,
    {
      code: "12041",
      status: 409,
      message: "A build configuration already exists for this Worker",
    },
  );
});

test("an update changes only what it sends, a null variable is deleted, and the trigger follows", async () => {
  const fixture = await connected();
  const at = { ...account, script_tag: fixture.script_tag };
  await builds.updateWorkerBuildConfig({
    ...at,
    production_settings: {
      environment_variables: {
        A: { value: "1", is_secret: false },
        S: { value: "secret", is_secret: true },
      },
    },
  });
  const updated = await builds.updateWorkerBuildConfig({
    ...at,
    git_repository: { branch: "release" },
    production_settings: {
      build_command: "echo built",
      environment_variables: {
        A: null as never,
        B: { value: "2", is_secret: false },
      },
    },
  });
  expect(updated.git_repository!.branch).toBe("release");
  expect(updated.production_settings).toEqual({
    ...fixture.config.production_settings,
    build_command: "echo built",
    environment_variables: {
      S: { value: null, is_secret: true, created_on: expect.any(String) },
      B: { value: "2", is_secret: false, created_on: expect.any(String) },
    },
  });
  expect(await builds.getWorkerBuildConfig(at)).toEqual(updated);
  const [trigger] = await builds.listTriggers({
    ...account,
    external_script_id: fixture.script_tag,
  });
  expect(trigger).toMatchObject({
    trigger_uuid: fixture.trigger.trigger_uuid,
    build_command: "echo built",
    branch_includes: ["release"],
  });
  await builds.updateTrigger({
    ...account,
    trigger_uuid: fixture.trigger.trigger_uuid,
    build_command: "echo trigger",
  });
  expect(await builds.getWorkerBuildConfig(at)).toEqual({
    ...updated,
    production_settings: {
      ...updated.production_settings,
      build_command: "echo trigger",
    },
  });
  let filters = { path_includes: ["*"], path_excludes: [] as string[] };
  for (const change of [
    { path_includes: ["src/*"], path_excludes: ["a/*", "b/*"] },
    { path_excludes: ["c/*"] },
    { build_command: "echo" },
    { path_excludes: [] },
  ]) {
    await builds.updateWorkerBuildConfig({
      ...at,
      production_settings: change,
    });
    filters = { ...filters, ...change };
    expect(
      (await builds.getWorkerBuildConfig(at)).production_settings,
    ).toMatchObject(filters);
  }
  expectError(
    await failure(builds.updateWorkerBuildConfig({ ...at } as never)),
    CloudflareInvalidInputError,
    { code: "12002", status: 400, message: "Invalid request body" },
  );
});

test(
  "a delete removes the triggers and deploy hooks, cancels a queued build and keeps the builds and the Worker",
  billable,
  async () => {
    const fixture = await connected();
    const at = { ...account, script_tag: fixture.script_tag };
    await builds.createDeployHook({
      ...account,
      script_name: fixture.script_tag,
      deploy_hook_name: "hook",
      branch: "main",
    });
    const start = () =>
      builds.createBuild({
        ...account,
        external_script_id: fixture.script_tag,
        branch: "main",
      });
    const finished = await start();
    expect((await stopped(finished.build_uuid)).build_outcome).toBe("success");
    const queued = await start();
    expect(await builds.deleteWorkerBuildConfig(at)).toBe("ok");

    expect(
      await builds.listTriggers({
        ...account,
        external_script_id: fixture.script_tag,
      }),
    ).toEqual([]);
    expect(
      await builds.listDeployHooks({
        ...account,
        script_name: fixture.script_tag,
      }),
    ).toEqual([]);
    const build = await stopped(queued.build_uuid);
    expect(build.build_outcome).toBe("cancelled");
    const { result } = await builds.listBuilds({
      ...account,
      external_script_id: fixture.script_tag,
    });
    expect(result.map((b) => b.build_uuid)).toEqual([
      queued.build_uuid,
      finished.build_uuid,
    ]);
    expect(
      await workers.getWorker({ ...account, worker_id: fixture.script_tag }),
    ).toMatchObject({ id: fixture.script_tag });

    const missing = {
      code: "12040",
      status: 404,
      message:
        "No build configuration associated with that script tag was found for this account",
    };
    for (const request of [
      () => builds.getWorkerBuildConfig(at),
      () =>
        builds.updateWorkerBuildConfig({
          ...at,
          production_settings: { build_command: "x" },
        }),
      () => builds.deleteWorkerBuildConfig(at),
    ]) {
      expectError(await failure(request()), CloudflareNotFoundError, missing);
    }
  },
);

test("a create refuses a build token that can't read the Artifacts repository", async () => {
  const from = await source();
  const token = await buildToken(disposableToken);
  expectError(
    await failure(
      builds.createWorkerBuildConfig({
        ...account,
        script_tag: from.script_tag,
        git_repository: gitRepository(from),
        production_settings: settings(token.build_token_uuid),
        previews_enabled: false,
        previews_base_config: settings(token.build_token_uuid),
      }),
    ),
    CloudflarePermissionError,
    {
      code: "12062",
      status: 401,
      message:
        "The Workers Builds token cannot authenticate with Cloudflare Artifacts",
    },
  );
  expectError(
    await failure(
      builds.getWorkerBuildConfig({ ...account, script_tag: from.script_tag }),
    ),
    CloudflareNotFoundError,
    { code: "12040", status: 404 },
  );
});

test("a cache purge answers ok and can repeat, and a purge or migration of an unknown Worker is not found", async () => {
  const fixture = await connected();
  const at = { ...account, script_tag: fixture.script_tag };
  expect(await builds.purgeWorkerBuildCache(at)).toBe("ok");
  expect(await builds.purgeWorkerBuildCache(at)).toBe("ok");
  const unknown = { ...account, script_tag: "f".repeat(32) };
  for (const request of [
    () => builds.purgeWorkerBuildCache(unknown),
    () => builds.migrateWorkerToPreviews(unknown),
  ]) {
    expectError(await failure(request()), CloudflareNotFoundError, {
      code: "12040",
      status: 404,
      message:
        "No build configuration associated with that script tag was found for this account",
    });
  }
});

test("an update of the repository changes only the branch", async () => {
  const fixture = await connected();
  const at = { ...account, script_tag: fixture.script_tag };
  const { git_repository } = fixture.config;
  const updated = await builds.updateWorkerBuildConfig({
    ...at,
    git_repository: {
      provider_type: "github",
      provider_account_id: "other",
      provider_account_name: "other",
      repo_id: "other",
      repo_name: "other",
      grant_id: "other",
      branch: "release",
    },
  } as never);
  expect(updated.git_repository).toEqual({
    ...git_repository,
    branch: "release",
  });
  expect(await builds.getWorkerBuildConfig(at)).toEqual(updated);
});

test("a create takes a tag that no Worker has and finds an Artifacts repository by name, but refuses an unknown build token, as an update does", async () => {
  const from = await source();
  const token = await buildToken();
  const script_tag = randomUUID().replaceAll("-", "");
  onTestFinished(async () => {
    await cleaned(() =>
      builds.deleteWorkerBuildConfig({ ...account, script_tag }),
    );
  });
  const unknown = "00000000-0000-4000-8000-000000000000";
  const body = {
    ...account,
    script_tag,
    git_repository: { ...gitRepository(from), repo_id: "other" },
    production_settings: settings(token.build_token_uuid),
    previews_enabled: false,
    previews_base_config: settings(token.build_token_uuid),
  };
  const message = "No build token associated with that uuid";
  expectError(
    await failure(
      builds.createWorkerBuildConfig({
        ...body,
        production_settings: settings(unknown),
      }),
    ),
    CloudflareNotFoundError,
    { code: "12012", status: 404, message },
  );
  const created = await builds.createWorkerBuildConfig(body);
  expect(created).toMatchObject({
    script_tag,
    git_repository: { repo_id: from.repo_id, repo_name: from.repo_name },
  });
  expectError(
    await failure(
      builds.updateWorkerBuildConfig({
        ...account,
        script_tag,
        production_settings: { build_token_uuid: unknown },
      }),
    ),
    CloudflareNotFoundError,
    { code: "12014", status: 404, message },
  );
});

test("a create refuses a request without a required member, with an incomplete variable or with a branch name that isn't 1 to 256 characters long", async () => {
  const from = await source();
  const token = await buildToken();
  const git_repository = gitRepository(from);
  const body = {
    script_tag: from.script_tag,
    git_repository,
    production_settings: settings(token.build_token_uuid),
    previews_enabled: false,
    previews_base_config: settings(token.build_token_uuid),
  };
  const without = (from: object, key: string) =>
    Object.fromEntries(Object.entries(from).filter(([name]) => name !== key));
  const bodies = [
    ...Object.keys(body).map((key) => without(body, key)),
    ...Object.keys(git_repository).map((key) => ({
      ...body,
      git_repository: without(git_repository, key),
    })),
    ...[false, true].flatMap((previews_enabled) =>
      (["production_settings", "previews_base_config"] as const).flatMap(
        (part) =>
          Object.keys(body[part]).map((key) => ({
            ...body,
            previews_enabled,
            [part]: without(body[part], key),
          })),
      ),
    ),
    ...(["production_settings", "previews_base_config"] as const).flatMap(
      (part) =>
        [{ value: "x" }, { is_secret: false }].map((A) => ({
          ...body,
          [part]: { ...body[part], environment_variables: { A } },
        })),
    ),
    ...badBranches.map((branch) => ({
      ...body,
      git_repository: { ...git_repository, branch },
    })),
  ];
  for (const incomplete of bodies) {
    const error = await failure(
      call(
        "POST /accounts/{account_id}/builds/workers",
        {
          path: account,
          body: incomplete,
        },
        { token: userToken },
      ),
    );
    expect(error).toMatchObject(invalidBody);
  }
});

test("an update refuses a 65th variable, a value over 5000 characters, an incomplete variable and a branch name that isn't 1 to 256 characters long", async () => {
  const fixture = await connected();
  const at = { ...account, script_tag: fixture.script_tag };
  const update = (environment_variables: Record<string, string>) =>
    builds.updateWorkerBuildConfig({
      ...at,
      production_settings: {
        environment_variables: Object.fromEntries(
          Object.entries(environment_variables).map(([name, value]) => [
            name,
            { value, is_secret: false },
          ]),
        ),
      },
    });
  const many = Object.fromEntries(
    Array.from({ length: 64 }, (_, i) => [`A${i}`, "x"]),
  );
  expectError(
    await failure(update({ ...many, B: "x" })),
    CloudflareInvalidInputError,
    {
      code: "12037",
      status: 400,
      message:
        "Too many environment variables. Maximum of 64 user environment variables allowed",
    },
  );
  expectError(
    await failure(update({ A: "x".repeat(5001) })),
    CloudflareInvalidInputError,
    invalidBody,
  );
  const value = "é".repeat(5000);
  const updated = await update({ A: value });
  expect(updated.production_settings!.environment_variables!.A!.value).toBe(
    value,
  );
  await builds.updateWorkerBuildConfig({
    ...at,
    previews_enabled: true,
    previews_base_config: {
      ...settings(fixture.token.build_token_uuid),
      deploy_command: "npx wrangler preview",
      root_directory: "/",
      path_includes: ["*"],
      path_excludes: [],
      build_caching_enabled: false,
    },
  });
  for (const part of ["production_settings", "previews_base_config"] as const) {
    const set = (A: object) =>
      builds.updateWorkerBuildConfig({
        ...at,
        [part]: { environment_variables: { A } },
      } as never);
    await set({ value: "kept", is_secret: false });
    for (const A of [{ value: "x" }, { is_secret: false }]) {
      expectError(
        await failure(set(A)),
        CloudflareInvalidInputError,
        invalidBody,
      );
    }
    const read = await builds.getWorkerBuildConfig(at);
    expect(read[part]!.environment_variables!.A).toMatchObject({
      value: "kept",
      is_secret: false,
    });
  }
  for (const branch of badBranches) {
    expectError(
      await failure(
        builds.updateWorkerBuildConfig({ ...at, git_repository: { branch } }),
      ),
      CloudflareInvalidInputError,
      invalidBody,
    );
  }
  const renamed = await builds.updateWorkerBuildConfig({
    ...at,
    git_repository: { branch: longestBranch },
  });
  expect(renamed.git_repository.branch).toBe(longestBranch);
});

test("deleting the Worker keeps its build configuration, trigger and deploy hook", async () => {
  const fixture = await connected();
  await builds.createDeployHook({
    ...account,
    script_name: fixture.script_tag,
    deploy_hook_name: "hook",
    branch: "main",
  });
  await workers.deleteWorker({
    ...account,
    worker_id: fixture.script_tag,
    force: true,
  });
  await sleep(15_000);
  expect(
    await builds.getWorkerBuildConfig({
      ...account,
      script_tag: fixture.script_tag,
    }),
  ).toEqual(fixture.config);
  expect(
    await builds.listTriggers({
      ...account,
      external_script_id: fixture.script_tag,
    }),
  ).toEqual([fixture.trigger]);
  expect(
    await builds.listDeployHooks({
      ...account,
      script_name: fixture.script_tag,
    }),
  ).toHaveLength(1);
});

test("turning Previews off keeps the base config, which turning them on again uses", async () => {
  const fixture = await connected();
  const at = { ...account, script_tag: fixture.script_tag };
  const base = {
    ...settings(fixture.token.build_token_uuid),
    deploy_command: "npx wrangler preview",
    root_directory: "/",
    path_includes: ["*"],
    path_excludes: [],
    build_caching_enabled: false,
  };
  const on = await builds.updateWorkerBuildConfig({
    ...at,
    previews_enabled: true,
    previews_base_config: base,
  });
  expect(on).toMatchObject({
    previews_enabled: true,
    previews_base_config: base,
  });
  const off = await builds.updateWorkerBuildConfig({
    ...at,
    previews_enabled: false,
  });
  expect(off).toEqual({ ...on, previews_enabled: false });
  expect(await builds.getWorkerBuildConfig(at)).toEqual(off);
  expect(
    await builds.updateWorkerBuildConfig({ ...at, previews_enabled: true }),
  ).toEqual(on);
});

test("a create turns Previews on only for a wrangler preview deploy command, and otherwise makes a legacy trigger", async () => {
  const from = await source();
  const token = await buildToken();
  const at = { ...account, script_tag: from.script_tag };
  for (const [deploy_command, previews_enabled, proposed, branches] of [
    ["npx wrangler preview", true, undefined, [["main"]]],
    [
      "npx wrangler versions upload",
      false,
      "npx wrangler preview",
      [["*"], ["main"]],
    ],
    ["npx wrangler deploy", false, null, [["*"], ["main"]]],
  ] as const) {
    const created = await builds.createWorkerBuildConfig({
      ...at,
      git_repository: gitRepository(from),
      production_settings: settings(token.build_token_uuid),
      previews_enabled: true,
      previews_base_config: {
        ...settings(token.build_token_uuid),
        deploy_command,
      },
    });
    expect(created.previews_enabled).toBe(previews_enabled);
    expect(created.previews_base_config!.deploy_command).toBe(deploy_command);
    expect(created.previews_base_config!.proposed_deploy_command).toBe(
      proposed,
    );
    expect(await builds.getWorkerBuildConfig(at)).toEqual(created);
    const updated = await builds.updateWorkerBuildConfig({
      ...at,
      production_settings: { build_command: "echo" },
    });
    expect(updated.previews_base_config).toEqual(created.previews_base_config);
    const triggers = await builds.listTriggers({
      ...account,
      external_script_id: from.script_tag,
    });
    expect(triggers.map((t) => t.branch_includes).sort()).toEqual(branches);
    await builds.deleteWorkerBuildConfig(at);
  }
});

test(
  "with auto_build_enabled false, a push to the production branch starts no build but a push to another branch makes and builds a Preview, and a create and an update can set it",
  billable,
  async () => {
    const from = await source();
    const token = await buildToken();
    const at = { ...account, script_tag: from.script_tag };
    const created = await builds.createWorkerBuildConfig({
      ...at,
      git_repository: gitRepository(from),
      production_settings: settings(token.build_token_uuid),
      previews_enabled: false,
      previews_base_config: settings(token.build_token_uuid),
      auto_build_enabled: false,
    });
    expect(created.auto_build_enabled).toBe(false);
    await from.push();
    await sleep(30_000);
    const list = { ...account, external_script_id: from.script_tag };
    expect((await builds.listBuilds(list)).result).toEqual([]);
    const manual = await builds.createBuild({ ...list, branch: "main" });
    expect(manual.status).toBe("queued");
    await builds.cancelBuild({ ...account, build_uuid: manual.build_uuid });

    const on = await builds.updateWorkerBuildConfig({
      ...at,
      auto_build_enabled: true,
    });
    expect(on).toEqual({ ...created, auto_build_enabled: true });
    const build = await buildOf(from.script_tag, await from.push());
    expect(build.build_trigger_metadata.build_trigger_source).toBe(
      "push_event",
    );
    await builds.cancelBuild({ ...account, build_uuid: build.build_uuid });
    const off = await builds.updateWorkerBuildConfig({
      ...at,
      auto_build_enabled: false,
    });
    expect(off).toEqual(created);
    const kept = await builds.updateWorkerBuildConfig({
      ...at,
      production_settings: { build_command: "echo" },
    });
    expect(kept.auto_build_enabled).toBe(false);
    expect(await builds.getWorkerBuildConfig(at)).toEqual(kept);

    const withPreviews = await builds.updateWorkerBuildConfig({
      ...at,
      previews_enabled: true,
      previews_base_config: {
        ...settings(token.build_token_uuid),
        deploy_command: "npx wrangler preview",
        root_directory: "/",
        path_includes: ["*"],
        path_excludes: [],
        build_caching_enabled: false,
      },
    });
    expect(withPreviews.auto_build_enabled).toBe(false);
    for (const count of [1, 2]) {
      await from.push("feature");
      const { result } = await until(
        () => builds.listPreviews(at),
        ({ result }) => result.length > 0,
      );
      expect(result).toMatchObject([{ branch: "feature", auto_build: true }]);
      const { preview_id } = result[0]!;
      const built = await until(
        () => builds.listPreviewBuilds({ ...at, preview_id }),
        ({ result }) => result.length === count,
      );
      expect(built.result[0]!.build_trigger_metadata.build_trigger_source).toBe(
        "push_event",
      );
    }
  },
);
