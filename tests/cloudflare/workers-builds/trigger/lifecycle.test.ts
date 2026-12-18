import { randomUUID } from "node:crypto";
import { expect, onTestFinished, test } from "vitest";
import {
  call,
  CloudflareAlreadyExistsError,
  CloudflareInvalidInputError,
  CloudflareNotFoundError,
} from "../../../../blueprints/cloudflare/transport.ts";
import {
  account,
  billable,
  builds,
  connected,
  expectError,
  failure,
  buildOf,
  invalidBody,
  badBranches,
  longestBranch,
  userToken,
  stopped,
  cleaned,
  until,
} from "../helpers.ts";

type Fixture = Awaited<ReturnType<typeof connected>>;

const branchTrigger = (fixture: Fixture, branch_includes: string[]) => ({
  ...account,
  trigger_name: "branches",
  external_script_id: fixture.script_tag,
  repo_connection_uuid: fixture.trigger.repo_connection.repo_connection_uuid,
  build_token_uuid: fixture.token.build_token_uuid,
  build_command: "",
  deploy_command: "npx wrangler versions upload",
  root_directory: "/",
  branch_includes,
  branch_excludes: ["main"],
  path_includes: ["*"],
  path_excludes: [],
});

test("a trigger made beside the production trigger has caching off by default, and its update and delete leave the other trigger", async () => {
  const fixture = await connected();
  const created = await builds.createTrigger(branchTrigger(fixture, ["*"]));
  expect(created).toMatchObject({
    trigger_name: "branches",
    external_script_id: fixture.script_tag,
    build_caching_enabled: false,
    build_token_name: fixture.token.build_token_name,
    deleted_on: null,
    repo_connection: fixture.trigger.repo_connection,
  });
  const updated = await builds.updateTrigger({
    ...account,
    trigger_uuid: created.trigger_uuid,
    build_command: "echo built",
    build_caching_enabled: true,
  });
  expect(updated).toEqual({
    ...created,
    build_command: "echo built",
    build_caching_enabled: true,
    modified_on: expect.any(String),
  });
  const listed = await builds.listTriggers({
    ...account,
    external_script_id: fixture.script_tag,
  });
  expect(listed).toHaveLength(2);
  expect(listed).toContainEqual(updated);

  expect(
    await builds.purgeTriggerBuildCache({
      ...account,
      trigger_uuid: created.trigger_uuid,
    }),
  ).toBe("ok");
  expect(
    await builds.deleteTrigger({
      ...account,
      trigger_uuid: created.trigger_uuid,
    }),
  ).toBe("ok");
  expect(
    (
      await builds.listTriggers({
        ...account,
        external_script_id: fixture.script_tag,
      })
    ).map((t) => t.trigger_uuid),
  ).toEqual([fixture.trigger.trigger_uuid]);

  const missing = {
    code: "12019",
    status: 404,
    message: "No trigger associated with that uuid was found for this account",
  };
  for (const request of [
    () =>
      builds.updateTrigger({
        ...account,
        trigger_uuid: created.trigger_uuid,
        build_command: "x",
      }),
    () =>
      builds.deleteTrigger({ ...account, trigger_uuid: created.trigger_uuid }),
  ]) {
    expectError(await failure(request()), CloudflareNotFoundError, missing);
  }
});

test("a trigger refuses a branch pattern other than one branch or every branch, and an empty update", async () => {
  const fixture = await connected();
  const invalid = {
    code: "12002",
    status: 400,
    message: "Invalid request body",
  };
  for (const branches of [["feature/*"], ["main", "release"]]) {
    expectError(
      await failure(builds.createTrigger(branchTrigger(fixture, branches))),
      CloudflareInvalidInputError,
      invalid,
    );
  }
  expectError(
    await failure(
      builds.updateTrigger({
        ...account,
        trigger_uuid: fixture.trigger.trigger_uuid,
      }),
    ),
    CloudflareInvalidInputError,
    invalid,
  );
  expectError(
    await failure(
      builds.updateTrigger({
        ...account,
        trigger_uuid: fixture.trigger.trigger_uuid,
        branch_includes: ["*"],
        branch_excludes: ["main"],
      }),
    ),
    CloudflareInvalidInputError,
    invalid,
  );
});

test(
  "deleting the production trigger cancels its builds and deletes the configuration, but keeps the builds",
  billable,
  async () => {
    const fixture = await connected();
    const start = () =>
      builds.createBuild({
        ...account,
        external_script_id: fixture.script_tag,
        branch: "main",
      });
    const finished = await start();
    expect((await stopped(finished.build_uuid)).build_outcome).toBe("success");
    await builds.createDeployHook({
      ...account,
      script_name: fixture.script_tag,
      deploy_hook_name: "hook",
      branch: "main",
    });
    const running = await start();
    await until(
      () => builds.getBuild({ ...account, build_uuid: running.build_uuid }),
      ({ status }) => status === "running",
    );
    const queued = await start();
    expect(
      await builds.deleteTrigger({
        ...account,
        trigger_uuid: fixture.trigger.trigger_uuid,
      }),
    ).toBe("ok");
    for (const { build_uuid } of [running, queued]) {
      expect(
        await until(
          () => builds.getBuild({ ...account, build_uuid }),
          ({ status }) => status === "stopped",
        ),
      ).toMatchObject({
        build_outcome: "cancelled",
        trigger: { deleted_on: expect.any(String) },
      });
    }
    const missing = {
      code: "12040",
      status: 404,
      message:
        "No build configuration associated with that script tag was found for this account",
    };
    expectError(
      await failure(
        builds.getWorkerBuildConfig({
          ...account,
          script_tag: fixture.script_tag,
        }),
      ),
      CloudflareNotFoundError,
      missing,
    );
    expectError(await failure(start()), CloudflareNotFoundError, missing);
    expect(
      await builds.listDeployHooks({
        ...account,
        script_name: fixture.script_tag,
      }),
    ).toEqual([]);
    expect(
      (
        await builds.listBuilds({
          ...account,
          external_script_id: fixture.script_tag,
        })
      ).result.map((build) => build.build_uuid),
    ).toEqual([queued.build_uuid, running.build_uuid, finished.build_uuid]);
  },
);

test("a cache purge of an unknown trigger is not found", async () => {
  expectError(
    await failure(
      builds.purgeTriggerBuildCache({
        ...account,
        trigger_uuid: "00000000-0000-4000-8000-000000000000",
      }),
    ),
    CloudflareNotFoundError,
    {
      code: "12019",
      status: 404,
      message:
        "No trigger associated with that uuid was found for this account",
    },
  );
});

test("an update ignores another Worker and another repository connection, and refuses them alone", async () => {
  const fixture = await connected();
  const other = await connected();
  const { trigger } = fixture;
  // The client leaves these members out of an update, so send them without it.
  const update = (body: object) =>
    call<{ result: unknown }>(
      "PATCH /accounts/{account_id}/builds/triggers/{trigger_uuid}",
      { path: { ...account, trigger_uuid: trigger.trigger_uuid }, body },
      { token: userToken },
    );
  const triggers = async ({ script_tag }: { script_tag: string }) =>
    builds.listTriggers({ ...account, external_script_id: script_tag });
  let build_command = "";
  for (const ignored of [
    { external_script_id: other.script_tag },
    {
      repo_connection_uuid: other.trigger.repo_connection.repo_connection_uuid,
    },
  ]) {
    expect(await failure(update(ignored))).toMatchObject(invalidBody);
    build_command += "echo;";
    const { result } = await update({ ...ignored, build_command });
    const expected = {
      ...trigger,
      build_command,
      modified_on: expect.any(String),
    };
    expect(result).toEqual(expected);
    expect(await triggers(fixture)).toEqual([expected]);
    expect(await triggers(other)).toEqual([other.trigger]);
  }
});

test("a second trigger for one branch is refused, and a trigger for a tag without a configuration makes one, also when no Worker has the tag", async () => {
  const fixture = await connected();
  const oneBranch = {
    ...branchTrigger(fixture, ["dev"]),
    branch_excludes: [],
  };
  expectError(
    await failure(builds.createTrigger(oneBranch)),
    CloudflareAlreadyExistsError,
    {
      code: "12042",
      status: 409,
      message: "A trigger already exists for this configuration",
    },
  );
  expect(
    await builds.listTriggers({
      ...account,
      external_script_id: fixture.script_tag,
    }),
  ).toHaveLength(1);

  const script_tag = randomUUID().replaceAll("-", "");
  onTestFinished(async () => {
    await cleaned(() =>
      builds.deleteWorkerBuildConfig({ ...account, script_tag }),
    );
  });
  const created = await builds.createTrigger({
    ...oneBranch,
    external_script_id: script_tag,
  });
  expect(created.external_script_id).toBe(script_tag);
  expect(
    await builds.getWorkerBuildConfig({ ...account, script_tag }),
  ).toMatchObject({
    git_repository: { repo_name: fixture.repo_name, branch: "dev" },
    production_settings: { deploy_command: oneBranch.deploy_command },
    previews_enabled: false,
  });
});

test("a trigger refuses an unknown build token or repository connection", async () => {
  const fixture = await connected();
  const unknown = "00000000-0000-4000-8000-000000000000";
  const at = { ...account, trigger_uuid: fixture.trigger.trigger_uuid };
  const body = branchTrigger(fixture, ["*"]);
  const noToken = "No build token associated with that uuid";
  for (const [request, code, message] of [
    [
      () => builds.createTrigger({ ...body, build_token_uuid: unknown }),
      "12012",
      noToken,
    ],
    [
      () => builds.createTrigger({ ...body, repo_connection_uuid: unknown }),
      "12011",
      "No build associated with that uuid was found for this account",
    ],
    [
      () => builds.updateTrigger({ ...at, build_token_uuid: unknown }),
      "12014",
      noToken,
    ],
  ] as const) {
    expectError(await failure(request()), CloudflareNotFoundError, {
      code,
      status: 404,
      message,
    });
  }
});

test("an update replaces the path filters it sends and keeps the others, and only path_excludes can be empty", async () => {
  const fixture = await connected();
  const at = { ...account, trigger_uuid: fixture.trigger.trigger_uuid };
  let filters = { path_includes: ["*"], path_excludes: [] as string[] };
  for (const change of [
    { path_includes: ["src/*", "lib/*"] },
    { path_excludes: ["a/*", "b/*"] },
    { path_includes: ["docs/*"] },
    { path_excludes: ["c/*"] },
    { build_command: "echo" },
    { path_excludes: [] },
  ]) {
    await builds.updateTrigger({ ...at, ...change });
    filters = { ...filters, ...change };
    const [read] = await builds.listTriggers({
      ...account,
      external_script_id: fixture.script_tag,
    });
    expect(read).toMatchObject(filters);
  }
  expectError(
    await failure(builds.updateTrigger({ ...at, path_includes: [] })),
    CloudflareInvalidInputError,
    invalidBody,
  );
});

test("two triggers of a Worker can have the same name", async () => {
  const fixture = await connected();
  const { trigger_name } = fixture.trigger;
  const created = await builds.createTrigger({
    ...branchTrigger(fixture, ["*"]),
    trigger_name,
  });
  expect(created.trigger_name).toBe(trigger_name);
  const at = { ...account, trigger_uuid: created.trigger_uuid };
  await builds.updateTrigger({ ...at, trigger_name: "other" });
  await builds.updateTrigger({ ...at, trigger_name });
  const listed = await builds.listTriggers({
    ...account,
    external_script_id: fixture.script_tag,
  });
  expect(listed.map((t) => t.trigger_name)).toEqual([
    trigger_name,
    trigger_name,
  ]);
});

test("a trigger takes a branch name of 1 to 256 characters", async () => {
  const fixture = await connected();
  const at = { ...account, trigger_uuid: fixture.trigger.trigger_uuid };
  // Builds accepts a tag that no Worker has, so this one has no triggers yet.
  const script_tag = randomUUID().replaceAll("-", "");
  onTestFinished(async () => {
    await cleaned(() =>
      builds.deleteWorkerBuildConfig({ ...account, script_tag }),
    );
  });
  const create = (branch: string) =>
    builds.createTrigger({
      ...branchTrigger(fixture, [branch]),
      external_script_id: script_tag,
      branch_excludes: [],
    });
  for (const branch of badBranches) {
    for (const request of [
      () => create(branch),
      () => builds.updateTrigger({ ...at, branch_includes: [branch] }),
    ]) {
      expectError(
        await failure(request()),
        CloudflareInvalidInputError,
        invalidBody,
      );
    }
  }
  expect((await create(longestBranch)).branch_includes).toEqual([
    longestBranch,
  ]);
  const updated = await builds.updateTrigger({
    ...at,
    branch_includes: [longestBranch],
  });
  expect(updated.branch_includes).toEqual([longestBranch]);
});

test(
  "path filters don't skip pushes to an Artifacts repository",
  billable,
  async () => {
    const fixture = await connected();
    const at = { ...account, trigger_uuid: fixture.trigger.trigger_uuid };
    for (const [file, filter] of [
      ["docs/a.md", { path_includes: ["src/*"], path_excludes: [] }],
      ["docs/b.md", { path_includes: ["*"], path_excludes: ["docs/*"] }],
    ] as const) {
      const updated = await builds.updateTrigger({
        ...at,
        path_includes: [...filter.path_includes],
        path_excludes: [...filter.path_excludes],
      });
      expect(updated).toMatchObject(filter);
      const commit = await fixture.push("main", { [file]: "text" });
      const build = await buildOf(fixture.script_tag, commit);
      expect(build.build_trigger_metadata.build_trigger_source).toBe(
        "push_event",
      );
      expect((await stopped(build.build_uuid)).build_outcome).toBe("success");
    }
  },
);
