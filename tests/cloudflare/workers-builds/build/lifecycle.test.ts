import { expect, test } from "vitest";
import { WorkersBuilds } from "../../../../blueprints/cloudflare/workers-builds.ts";
import { Workers } from "../../../../blueprints/cloudflare/workers.ts";
import {
  CloudflareInvalidInputError,
  CloudflareNotFoundError,
  CloudflarePermissionError,
} from "../../../../blueprints/cloudflare/transport.ts";
import {
  account,
  builds,
  connected,
  disposableToken,
  expectError,
  failure,
  project,
  buildOf,
  invalidBody,
  badBranches,
  longestBranch,
  queuedBuild,
  source,
  stopped,
  until,
  billable,
} from "../helpers.ts";

const workers = new Workers();

test(
  "a build started for a Worker goes from queued to a successful stop and deploys the Worker",
  billable,
  async () => {
    const fixture = await connected();
    const started = await builds.createBuild({
      ...account,
      external_script_id: fixture.script_tag,
      branch: "main",
    });
    expect(started).toMatchObject({
      ...queuedBuild,
      trigger: {
        ...queuedBuild.trigger,
        trigger_uuid: fixture.trigger.trigger_uuid,
      },
      build_trigger_metadata: {
        build_trigger_source: "manual",
        branch: "main",
        commit_hash: "",
        commit_message: "",
        author: "",
        build_token_uuid: fixture.token.build_token_uuid,
        provider_type: "cloudflare_artifacts",
        repo_name: "app",
        provider_account_name: fixture.namespace,
        environment_variables: {},
      },
    });
    expect(started.trigger).not.toHaveProperty("build_token_uuid");
    const done = await stopped(started.build_uuid);
    expect(done).toMatchObject({
      build_uuid: started.build_uuid,
      status: "stopped",
      build_outcome: "success",
      initializing_on: expect.any(String),
      running_on: expect.any(String),
      stopped_on: expect.any(String),
    });
    expect(done.trigger).toEqual(started.trigger);
    expect(done.build_trigger_metadata.commit_hash).toBe("");
    expect(done).not.toHaveProperty("preview_url");
    const order = [
      done.created_on,
      done.initializing_on,
      done.running_on,
      done.stopped_on,
    ];
    expect([...order].sort()).toEqual(order);

    const { result, result_info } = await builds.listBuilds({
      ...account,
      external_script_id: fixture.script_tag,
    });
    expect(result).toMatchObject([
      { build_uuid: started.build_uuid, trigger: started.trigger },
    ]);
    expect(result_info).toMatchObject({
      page: 1,
      per_page: 50,
      total_count: 1,
    });

    const {
      result: { deployments },
    } = await workers.listDeployments({
      ...account,
      script_name: fixture.worker,
    });
    const version_id = deployments[0]!.versions[0]!.version_id;
    const byVersion = await builds.getBuildsByVersion({
      ...account,
      version_ids: ["00000000-0000-4000-8000-000000000000", version_id],
    });
    expect(Object.keys(byVersion.builds)).toEqual([version_id]);
    expect(byVersion.builds[version_id]!.build_uuid).toBe(started.build_uuid);
    const latest = await builds.getLatestBuilds({
      ...account,
      external_script_ids: ["f".repeat(32), fixture.script_tag],
    });
    expect(Object.keys(latest.builds)).toEqual([fixture.script_tag]);
    expect(latest.builds[fixture.script_tag]!.build_uuid).toBe(
      started.build_uuid,
    );
  },
);

test(
  "the logs give timestamped lines and the phases of the build, and a token without a Builds permission can't read the build or its logs",
  billable,
  async () => {
    const fixture = await connected();
    const started = await builds.createBuild({
      ...account,
      external_script_id: fixture.script_tag,
      branch: "main",
    });
    await stopped(started.build_uuid);
    const logs = await builds.getBuildLogs({
      ...account,
      build_uuid: started.build_uuid,
    });
    expect(logs).toEqual({
      cursor: expect.any(String),
      truncated: false,
      lines: expect.any(Array),
      events: expect.any(Array),
    });
    const [time, text] = logs.lines[0] as [number, string];
    expect(time).toBeGreaterThan(Date.parse(started.created_on) - 60_000);
    expect(typeof text).toBe("string");
    expect(logs.events.map((e) => e.type)).toEqual([
      "initializing",
      "cloning",
      "installing_tools_and_deps",
      "deploying",
    ]);
    const unprivileged = new WorkersBuilds({ token: disposableToken });
    const at = { ...account, build_uuid: started.build_uuid };
    for (const request of [
      () => unprivileged.getBuild(at),
      () => unprivileged.getBuildLogs(at),
    ]) {
      expectError(await failure(request()), CloudflarePermissionError, {
        code: "12004",
        status: 403,
        message: "Forbidden",
      });
    }
    const next = await builds.getBuildLogs({
      ...account,
      build_uuid: started.build_uuid,
      cursor: logs.cursor,
    });
    expect(next.lines).toEqual([]);
  },
);

test(
  "a push to the production branch starts a build of its commit",
  billable,
  async () => {
    const fixture = await connected();
    const commit = await fixture.push(
      "main",
      project(fixture.worker, "v2"),
      "second",
    );
    const { result } = await until(
      () =>
        builds.listBuilds({
          ...account,
          external_script_id: fixture.script_tag,
        }),
      ({ result }) => result.length > 0,
    );
    expect(result[0]!.build_trigger_metadata).toMatchObject({
      build_trigger_source: "push_event",
      branch: "main",
      commit_hash: commit,
      commit_message: "second",
      author: "Test",
    });
    await stopped(result[0]!.build_uuid);
  },
);

test(
  "a cancel stops a queued build and can repeat, and a retry starts a new build of the same branch",
  billable,
  async () => {
    const fixture = await connected();
    const queued = await builds.createBuild({
      ...account,
      external_script_id: fixture.script_tag,
      branch: "main",
    });
    const cancelled = await builds.cancelBuild({
      ...account,
      build_uuid: queued.build_uuid,
    });
    expect(cancelled).toEqual({
      build_uuid: queued.build_uuid,
      build_outcome: "cancelled",
      stopped_on: expect.any(String),
    });
    expect(
      await builds.cancelBuild({ ...account, build_uuid: queued.build_uuid }),
    ).toEqual(cancelled);
    expect(await stopped(queued.build_uuid)).toMatchObject({
      status: "stopped",
      build_outcome: "cancelled",
    });

    const retried = await builds.retryBuild({
      ...account,
      script_tag: fixture.script_tag,
      build_uuid: queued.build_uuid,
    });
    expect(retried.build_uuid).not.toBe(queued.build_uuid);
    expect(retried).toMatchObject(queuedBuild);
    expect(retried.build_trigger_metadata).toMatchObject({
      build_trigger_source: "retry",
      branch: "main",
    });
    const listed = await builds.listBuilds({
      ...account,
      external_script_id: fixture.script_tag,
    });
    expect(listed.result.map((build) => build.build_uuid)).toEqual([
      retried.build_uuid,
      queued.build_uuid,
    ]);
    const done = await stopped(retried.build_uuid);
    expect(done.build_outcome).toBe("success");
    expect(
      await builds.cancelBuild({ ...account, build_uuid: retried.build_uuid }),
    ).toMatchObject({ build_outcome: "success" });
  },
);

test(
  "a build started through a trigger needs a branch or a commit",
  billable,
  async () => {
    const fixture = await connected();
    const at = { ...account, trigger_uuid: fixture.trigger.trigger_uuid };
    for (const body of [{}, ...badBranches.map((branch) => ({ branch }))]) {
      expectError(
        await failure(builds.createTriggerBuild({ ...at, ...body } as never)),
        CloudflareInvalidInputError,
        invalidBody,
      );
    }
    const longest = await builds.createTriggerBuild({
      ...at,
      branch: longestBranch,
    });
    expect(longest.build_trigger_metadata.branch).toBe(longestBranch);
    await builds.cancelBuild({ ...account, build_uuid: longest.build_uuid });
    const started = await builds.createTriggerBuild({
      ...account,
      trigger_uuid: fixture.trigger.trigger_uuid,
      branch: "main",
    });
    expect(started).toMatchObject(queuedBuild);
    expect(started.trigger.trigger_uuid).toBe(fixture.trigger.trigger_uuid);
    expect(started.build_trigger_metadata.build_trigger_source).toBe("manual");
    await builds.cancelBuild({ ...account, build_uuid: started.build_uuid });
  },
);

test(
  "a build whose deploy command fails stops with outcome fail",
  billable,
  async () => {
    const fixture = await connected();
    await builds.updateWorkerBuildConfig({
      ...account,
      script_tag: fixture.script_tag,
      production_settings: { deploy_command: "exit 3" },
    });
    const started = await builds.createBuild({
      ...account,
      external_script_id: fixture.script_tag,
      branch: "main",
    });
    expect(await stopped(started.build_uuid)).toMatchObject({
      status: "stopped",
      build_outcome: "fail",
    });
  },
);

test("build reads answer not found for an unknown build, and the list of an unknown Worker is empty", async () => {
  const at = { ...account, build_uuid: "00000000-0000-4000-8000-000000000000" };
  for (const request of [
    () => builds.getBuild(at),
    () => builds.getBuildLogs(at),
    () => builds.cancelBuild(at),
  ]) {
    expectError(await failure(request()), CloudflareNotFoundError, {
      code: "12011",
      status: 404,
      message: "No build associated with that uuid was found for this account",
    });
  }
  expect(
    (
      await builds.listBuilds({
        ...account,
        external_script_id: "f".repeat(32),
      })
    ).result,
  ).toEqual([]);
});

test(
  "a retry refuses a running build and an unknown build",
  billable,
  async () => {
    const fixture = await connected();
    const started = await builds.createBuild({
      ...account,
      external_script_id: fixture.script_tag,
      branch: "main",
    });
    await until(
      () => builds.getBuild({ ...account, build_uuid: started.build_uuid }),
      ({ status }) => status === "running",
    );
    expectError(
      await failure(
        builds.retryBuild({
          ...account,
          script_tag: fixture.script_tag,
          build_uuid: started.build_uuid,
        }),
      ),
      CloudflareInvalidInputError,
      {
        code: "12027",
        status: 400,
        message: "Cannot retry a build that is still running",
      },
    );
    expectError(
      await failure(
        builds.retryBuild({
          ...account,
          script_tag: fixture.script_tag,
          build_uuid: "00000000-0000-4000-8000-000000000000",
        }),
      ),
      CloudflareNotFoundError,
      {
        code: "12011",
        status: 404,
        message:
          "No build associated with that uuid was found for this account",
      },
    );
  },
);

test("the version and latest lookups refuse an empty list or more than 20 IDs", async () => {
  const ids = (prefix: string) =>
    Array.from({ length: 21 }, (_, i) => prefix + String(i).padStart(2, "0"));
  for (const request of [
    () => builds.getBuildsByVersion({ ...account, version_ids: [] }),
    () =>
      builds.getBuildsByVersion({
        ...account,
        version_ids: ids("00000000-0000-4000-8000-0000000000"),
      }),
    () => builds.getLatestBuilds({ ...account, external_script_ids: [] }),
    () =>
      builds.getLatestBuilds({
        ...account,
        external_script_ids: ids("f".repeat(30)),
      }),
  ]) {
    expectError(await failure(request()), CloudflareInvalidInputError, {
      code: "12013",
      status: 400,
      message: "Invalid query parameter",
    });
  }
});

test("a build started through an unknown trigger is not found", async () => {
  expectError(
    await failure(
      builds.createTriggerBuild({
        ...account,
        trigger_uuid: "00000000-0000-4000-8000-000000000000",
        branch: "main",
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

test(
  "a retry keeps the commit and uses the trigger's current settings, and a cancel stops a running build",
  billable,
  async () => {
    const fixture = await connected();
    await builds.upsertEnvironmentVariables({
      ...account,
      trigger_uuid: fixture.trigger.trigger_uuid,
      body: {
        PLAIN: { value: "plain", is_secret: false },
        SECRET: { value: "hidden", is_secret: true },
      },
    });
    const commit = await fixture.push();
    const pushed = await buildOf(fixture.script_tag, commit);
    await stopped(pushed.build_uuid);
    expect(pushed.build_trigger_metadata.environment_variables).toMatchObject({
      PLAIN: { value: "plain", is_secret: false },
      SECRET: { value: null, is_secret: true },
    });
    expect(JSON.stringify(pushed)).not.toContain("hidden");
    await builds.updateTrigger({
      ...account,
      trigger_uuid: fixture.trigger.trigger_uuid,
      build_command: "sleep 60",
    });
    const reread = await builds.getBuild({
      ...account,
      build_uuid: pushed.build_uuid,
    });
    expect(reread.trigger.build_command).toBe("sleep 60");
    expect(reread.build_trigger_metadata).toEqual(
      pushed.build_trigger_metadata,
    );
    const other = await source();
    expectError(
      await failure(
        builds.retryBuild({
          ...account,
          script_tag: other.script_tag,
          build_uuid: pushed.build_uuid,
        }),
      ),
      CloudflareNotFoundError,
      { code: "12011", status: 404 },
    );
    const retried = await builds.retryBuild({
      ...account,
      script_tag: fixture.script_tag,
      build_uuid: pushed.build_uuid,
    });
    expect(retried.build_trigger_metadata).toMatchObject({
      build_trigger_source: "retry",
      commit_hash: commit,
      build_command: "sleep 60",
    });
    const at = { ...account, build_uuid: retried.build_uuid };
    await until(
      () => builds.getBuild(at),
      ({ status }) => status === "running",
    );
    expect(await builds.cancelBuild(at)).toMatchObject({
      build_outcome: "cancelled",
    });
    expect((await stopped(retried.build_uuid)).build_outcome).toBe("cancelled");
  },
);

test(
  "a build of a commit has no branch, a build of a branch that doesn't exist fails, and a build needs one of them",
  billable,
  async () => {
    const fixture = await connected();
    const at = { ...account, external_script_id: fixture.script_tag };
    const commit = await fixture.push("other");
    const ofCommit = await builds.createBuild({ ...at, commit_hash: commit });
    expect(ofCommit.build_trigger_metadata).toMatchObject({
      branch: "",
      commit_hash: commit,
    });
    expect(await stopped(ofCommit.build_uuid)).toMatchObject({
      build_outcome: "success",
      build_trigger_metadata: { branch: "" },
    });
    const missing = await builds.createBuild({ ...at, branch: "missing" });
    expect(missing.status).toBe("queued");
    expect((await stopped(missing.build_uuid)).build_outcome).toBe("fail");
    for (const body of [{}, ...badBranches.map((branch) => ({ branch }))]) {
      expectError(
        await failure(builds.createBuild({ ...at, ...body } as never)),
        CloudflareInvalidInputError,
        invalidBody,
      );
    }
    const longest = await builds.createBuild({ ...at, branch: longestBranch });
    expect(longest.build_trigger_metadata.branch).toBe(longestBranch);
    await builds.cancelBuild({ ...account, build_uuid: longest.build_uuid });
  },
);

test(
  "a build of a legacy trigger that uploads a version has a preview_url",
  billable,
  async () => {
    const fixture = await connected();
    // A version upload needs a Worker that has been deployed.
    const first = await builds.createBuild({
      ...account,
      external_script_id: fixture.script_tag,
      branch: "main",
    });
    expect((await stopped(first.build_uuid)).build_outcome).toBe("success");
    await builds.createTrigger({
      ...account,
      trigger_name: "branches",
      external_script_id: fixture.script_tag,
      repo_connection_uuid:
        fixture.trigger.repo_connection.repo_connection_uuid,
      build_token_uuid: fixture.token.build_token_uuid,
      build_command: "",
      deploy_command: "npx wrangler versions upload",
      root_directory: "/",
      branch_includes: ["*"],
      branch_excludes: ["main"],
      path_includes: ["*"],
      path_excludes: [],
    });
    const commit = await fixture.push("feature");
    const pushed = await buildOf(fixture.script_tag, commit);
    const done = await stopped(pushed.build_uuid);
    expect(done.build_outcome).toBe("success");
    expect(done.preview_url).toMatch(/^https:\/\/.+\.workers\.dev/);
    const listed = await buildOf(fixture.script_tag, commit);
    expect(listed).not.toHaveProperty("preview_url");
  },
);
