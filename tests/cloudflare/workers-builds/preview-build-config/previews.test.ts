import { expect, test } from "vitest";
import {
  call,
  CloudflareAlreadyExistsError,
  CloudflareInvalidInputError,
  CloudflareNotFoundError,
} from "../../../../blueprints/cloudflare/transport.ts";
import {
  account,
  builds,
  connected,
  expectError,
  failure,
  invalidBody,
  badBranches,
  longestBranch,
  queuedBuild,
  stopped,
  until,
  billable,
} from "../helpers.ts";

test(
  "a push to another branch makes a Preview with its own trigger and builds, which an update can stop building on push, and turning Previews off empties the list and keeps the Preview",
  billable,
  async () => {
    const fixture = await connected();
    const at = { ...account, script_tag: fixture.script_tag };
    const base = {
      deploy_command: "npx wrangler preview",
      build_command: "",
      build_token_uuid: fixture.token.build_token_uuid,
    };
    expectError(
      await failure(
        builds.updateWorkerBuildConfig({ ...at, previews_enabled: true }),
      ),
      CloudflareInvalidInputError,
      {
        code: "12059",
        status: 400,
        message:
          "Cannot enable previews before preview settings exist. Send previews_base_config in the same request.",
      },
    );
    expectError(
      await failure(
        builds.updateWorkerBuildConfig({
          ...at,
          previews_enabled: true,
          previews_base_config: base,
        }),
      ),
      CloudflareInvalidInputError,
      {
        code: "12002",
        status: 400,
        message:
          "When enabling builds for the first time, all settings must be provided",
      },
    );
    await builds.updateWorkerBuildConfig({
      ...at,
      previews_enabled: true,
      previews_base_config: {
        ...base,
        root_directory: "/",
        path_includes: ["*"],
        path_excludes: [],
        build_caching_enabled: false,
      },
    });
    expect(await builds.listPreviews(at)).toMatchObject({ result: [] });
    await fixture.push("feature");
    const { result } = await until(
      () => builds.listPreviews(at),
      ({ result }) => result.length > 0,
    );
    expect(result).toEqual([
      {
        preview_id: expect.stringMatching(/^[0-9a-f]{32}$/),
        branch: "feature",
        auto_build: true,
        auto_delete: true,
      },
    ]);
    const { preview_id } = result[0]!;
    const preview = await builds.getPreview({ ...at, preview_id });
    expect(preview).toEqual({
      ...result[0],
      settings: {
        build_command: "",
        deploy_command: "npx wrangler preview",
        root_directory: "/",
        build_caching_enabled: false,
        path_includes: ["*"],
        path_excludes: [],
        build_token_uuid: fixture.token.build_token_uuid,
        environment_variables: {},
      },
    });
    // The Builds Preview is the Workers Preview with the same ID.
    const workersPreview = await call<{ result: unknown }>(
      "GET /accounts/{account_id}/workers/workers/{worker_id}/previews/{preview_id}",
      { path: { ...account, worker_id: fixture.script_tag, preview_id } },
    );
    expect(workersPreview.result).toMatchObject({
      id: preview_id,
      name: "feature",
    });

    const previewBuilds = await until(
      () => builds.listPreviewBuilds({ ...at, preview_id }),
      ({ result }) => result.length > 0,
    );
    const [build] = previewBuilds.result;
    expect(build!.trigger).toMatchObject({
      external_script_id: preview_id,
      trigger_name: "feature",
      branch_includes: ["feature"],
    });
    expect(build!.build_trigger_metadata.build_trigger_source).toBe(
      "push_event",
    );
    const done = await stopped(build!.build_uuid);
    expect(done.build_outcome).toBe("success");
    // The API model has a preview_url, but a Preview build doesn't answer with one.
    expect(done).not.toHaveProperty("preview_url");
    // Preview builds are not builds of the Worker.
    expect(
      (
        await builds.listBuilds({
          ...account,
          external_script_id: fixture.script_tag,
        })
      ).result,
    ).toEqual([]);

    const updated = await builds.updatePreview({
      ...at,
      preview_id,
      auto_build: false,
    });
    expect(updated).toEqual({ ...preview, auto_build: false });
    // The Previews base config reaches existing Previews only on request.
    const previewCommand = async () =>
      (await builds.getPreview({ ...at, preview_id })).settings!.build_command;
    await builds.updateWorkerBuildConfig({
      ...at,
      previews_base_config: { build_command: "echo base" },
    });
    expect(await previewCommand()).toBe("");
    await builds.updateWorkerBuildConfig({
      ...at,
      patch_existing_previews: "true",
      previews_base_config: { build_command: "echo existing" },
    });
    expect(await previewCommand()).toBe("echo existing");
    await fixture.push("feature");
    await new Promise((resolve) => setTimeout(resolve, 20_000));
    expect(
      (await builds.listPreviewBuilds({ ...at, preview_id })).result,
    ).toHaveLength(1);
    const manual = await builds.createPreviewBuild({
      ...at,
      preview_id,
      branch: "feature",
    });
    expect(manual).toMatchObject({
      ...queuedBuild,
      build_trigger_metadata: { build_trigger_source: "manual" },
    });
    const [latest] = (await builds.listPreviewBuilds({ ...at, preview_id }))
      .result;
    expect(latest).toMatchObject({
      ...queuedBuild,
      build_uuid: manual.build_uuid,
    });
    await builds.cancelBuild({ ...account, build_uuid: manual.build_uuid });

    await builds.updateWorkerBuildConfig({ ...at, previews_enabled: false });
    expect((await builds.listPreviews(at)).result).toEqual([]);
    const kept = await call<{ result: unknown }>(
      "GET /accounts/{account_id}/workers/workers/{worker_id}/previews/{preview_id}",
      { path: { ...account, worker_id: fixture.script_tag, preview_id } },
    );
    expect(kept.result).toMatchObject({ id: preview_id });
  },
);

test("Preview calls answer not found for an unknown Preview", async () => {
  const fixture = await connected();
  const at = {
    ...account,
    script_tag: fixture.script_tag,
    preview_id: "0".repeat(32),
  };
  for (const request of [
    () => builds.getPreview(at),
    () => builds.updatePreview({ ...at, auto_build: false }),
    () => builds.listPreviewBuilds(at),
    () => builds.createPreviewBuild({ ...at, branch: "main" }),
  ]) {
    expectError(await failure(request()), CloudflareNotFoundError, {
      code: "12043",
      status: 404,
      message: "No preview associated with that id was found for this Worker",
    });
  }
});

test(
  "an update changes a Preview's branch and settings but not to another Preview's branch, and deleting the configuration empties the list and keeps the Previews",
  billable,
  async () => {
    const fixture = await connected();
    const at = { ...account, script_tag: fixture.script_tag };
    await builds.updateWorkerBuildConfig({
      ...at,
      previews_enabled: true,
      previews_base_config: {
        deploy_command: "npx wrangler preview",
        build_command: "",
        build_token_uuid: fixture.token.build_token_uuid,
        root_directory: "/",
        path_includes: ["*"],
        path_excludes: [],
        build_caching_enabled: false,
      },
    });
    for (const branch of ["one", "two", "gone"]) await fixture.push(branch);
    const listed = await until(
      () => builds.listPreviews(at),
      ({ result }) => result.length === 3,
    );
    const idOf = (branch: string) => ({
      ...at,
      preview_id: listed.result.find((p) => p.branch === branch)!.preview_id,
    });
    const one = idOf("one");
    const before = await builds.getPreview(one);
    expectError(
      await failure(builds.updatePreview({ ...one, branch: "two" })),
      CloudflareAlreadyExistsError,
      {
        code: "12061",
        status: 409,
        message:
          "Another preview for this Worker is already tracking that branch",
      },
    );
    for (const request of [
      () => builds.updatePreview(one),
      () => builds.createPreviewBuild(one as never),
      ...badBranches.map(
        (branch) => () => builds.updatePreview({ ...one, branch }),
      ),
      ...badBranches.map(
        (branch) => () => builds.createPreviewBuild({ ...one, branch }),
      ),
      ...[{ value: "x" }, { is_secret: false }].map(
        (A) => () =>
          builds.updatePreview({
            ...one,
            settings: { environment_variables: { A } },
          } as never),
      ),
    ]) {
      expectError(
        await failure(request()),
        CloudflareInvalidInputError,
        invalidBody,
      );
    }
    const longest = await builds.createPreviewBuild({
      ...one,
      branch: longestBranch,
    });
    expect(longest.build_trigger_metadata.branch).toBe(longestBranch);
    await builds.cancelBuild({ ...account, build_uuid: longest.build_uuid });
    let filters = { path_includes: ["*"], path_excludes: [] as string[] };
    for (const change of [
      { path_includes: ["src/*"], path_excludes: ["a/*", "b/*"] },
      { path_excludes: ["c/*"] },
      { build_command: "" },
      { path_excludes: [] },
      { path_includes: ["*"] },
    ]) {
      await builds.updatePreview({ ...one, settings: change });
      filters = { ...filters, ...change };
      expect((await builds.getPreview(one)).settings).toMatchObject(filters);
    }
    const changed = await builds.updatePreview({
      ...one,
      branch: "three",
      auto_delete: false,
      settings: {
        build_command: "echo preview",
        environment_variables: {
          A: { value: "a", is_secret: false },
          B: { value: "b", is_secret: true },
        },
      },
    });
    expect(changed).toEqual({
      ...before,
      branch: "three",
      auto_delete: false,
      settings: {
        ...before.settings,
        build_command: "echo preview",
        environment_variables: {
          A: { value: "a", is_secret: false, created_on: expect.any(String) },
          B: { value: null, is_secret: true, created_on: expect.any(String) },
        },
      },
    });
    const cleared = await builds.updatePreview({
      ...one,
      settings: { environment_variables: { A: null as never } },
    });
    expect(cleared).toEqual({
      ...changed,
      settings: {
        ...changed.settings,
        environment_variables: {
          B: changed.settings!.environment_variables!.B,
        },
      },
    });
    expect(await builds.getPreview(one)).toEqual(cleared);

    const workersPreviews = async () =>
      (
        await call<{ result: { id: string }[] }>(
          "GET /accounts/{account_id}/workers/workers/{worker_id}/previews",
          { path: { ...account, worker_id: fixture.script_tag } },
        )
      ).result.map(({ id }) => id);
    const gone = idOf("gone");
    await fixture.deleteBranch("gone");
    await until(
      async () => (await builds.listPreviews(at)).result.map((p) => p.branch),
      (branches) => !branches.includes("gone"),
    );
    await until(workersPreviews, (ids) => !ids.includes(gone.preview_id));

    const kept = [one.preview_id, idOf("two").preview_id].sort();
    expect(
      (await builds.listPreviews(at)).result.map((p) => p.preview_id).sort(),
    ).toEqual(kept);
    await builds.deleteWorkerBuildConfig(at);
    expect((await builds.listPreviews(at)).result).toEqual([]);
    for (const request of [
      () => builds.getPreview(one),
      () => builds.updatePreview({ ...one, auto_build: false }),
      () => builds.listPreviewBuilds(one),
      () => builds.createPreviewBuild({ ...one, branch: "three" }),
    ]) {
      expectError(await failure(request()), CloudflareNotFoundError, {
        code: "12040",
        status: 404,
      });
    }
    expect((await workersPreviews()).sort()).toEqual(kept);
  },
);
