import { expect, test } from "vitest";
import { WorkersBuilds } from "../../../../blueprints/cloudflare/workers-builds.ts";
import {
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
  until,
  billable,
  invalidBody,
  badBranches,
  source,
} from "../helpers.ts";

// The trigger needs no token. The hook's UUID is the secret.
const anonymous = new WorkersBuilds({ token: "" });

test("a hook made with the Worker's name answers with its tag, and its name is unique for the Worker and at most 58 characters", async () => {
  const fixture = await connected();
  const hook = await builds.createDeployHook({
    ...account,
    script_name: fixture.worker,
    deploy_hook_name: "a".repeat(58),
    branch: "main",
  });
  expect(hook).toEqual({
    deploy_hook_uuid: expect.stringMatching(/^[0-9a-f-]{36}$/),
    deploy_hook_name: "a".repeat(58),
    external_script_id: fixture.script_tag,
    branch: "main",
    created_on: expect.any(String),
    modified_on: expect.any(String),
  });
  const at = {
    ...account,
    script_name: fixture.script_tag,
    deploy_hook_uuid: hook.deploy_hook_uuid,
  };
  expect(await builds.getDeployHook(at)).toEqual(hook);
  expect(
    await builds.getDeployHook({ ...at, script_name: fixture.worker }),
  ).toEqual(hook);
  expect(
    await builds.listDeployHooks({ ...account, script_name: fixture.worker }),
  ).toEqual([{ ...hook, latest_build: null }]);

  expectError(
    await failure(
      builds.createDeployHook({
        ...account,
        script_name: fixture.script_tag,
        deploy_hook_name: "a".repeat(58),
        branch: "other",
      }),
    ),
    CloudflareAlreadyExistsError,
    {
      code: "12049",
      status: 409,
      message:
        "A deploy hook with that name already exists for this Worker. Choose a different name.",
    },
  );
  for (const deploy_hook_name of ["a".repeat(59), ""]) {
    expectError(
      await failure(
        builds.createDeployHook({
          ...account,
          script_name: fixture.script_tag,
          deploy_hook_name,
          branch: "main",
        }),
      ),
      CloudflareInvalidInputError,
      { code: "12002", status: 400, message: "Invalid request body" },
    );
  }
  const error = await failure(
    builds.getDeployHook({ ...at, script_name: (await source()).script_tag }),
  );
  expectError(error, CloudflareNotFoundError, {
    code: "12000",
    status: 404,
    message: "Not found",
  });
});

test(
  "a trigger gives the build that a hook of the same branch started until that build runs, and the build records the hook",
  billable,
  async () => {
    const fixture = await connected();
    const hook = await builds.createDeployHook({
      ...account,
      script_name: fixture.script_tag,
      deploy_hook_name: "deploy",
      branch: "main",
    });
    const other = await builds.createDeployHook({
      ...account,
      script_name: fixture.script_tag,
      deploy_hook_name: "other",
      branch: "main",
    });
    const first = await anonymous.triggerDeployHook({
      deploy_hook_uuid: hook.deploy_hook_uuid,
    });
    expect(first).toEqual({
      build_uuid: expect.any(String),
      status: "queued",
      created_on: expect.any(String),
      already_exists: false,
    });
    // The build can begin initializing between these calls.
    const same = {
      ...first,
      status: expect.stringMatching(/^(queued|initializing)$/),
      already_exists: true,
    };
    const second = await anonymous.triggerDeployHook({
      deploy_hook_uuid: hook.deploy_hook_uuid,
    });
    expect(second).toEqual(same);
    expect(
      await anonymous.triggerDeployHook({
        deploy_hook_uuid: other.deploy_hook_uuid,
      }),
    ).toEqual(same);
    const build = await builds.getBuild({
      ...account,
      build_uuid: first.build_uuid,
    });
    expect(build).toMatchObject({
      deploy_hook: { deploy_hook_name: "deploy" },
      build_trigger_metadata: {
        build_trigger_source: "deploy_hook",
        branch: "main",
      },
    });
    const hooks = await builds.listDeployHooks({
      ...account,
      script_name: fixture.script_tag,
    });
    const listed = hooks.find((h) => h.deploy_hook_name === "deploy");
    expect(listed!.latest_build).toEqual({ created_on: first.created_on });
    const at = { ...account, build_uuid: first.build_uuid };
    await until(
      () => builds.getBuild(at),
      ({ status }) => status === "initializing",
    );
    expect(
      await anonymous.triggerDeployHook({
        deploy_hook_uuid: hook.deploy_hook_uuid,
      }),
    ).toMatchObject({ build_uuid: first.build_uuid, already_exists: true });
    await until(
      () => builds.getBuild(at),
      ({ status }) => status === "running",
    );
    const third = await anonymous.triggerDeployHook({
      deploy_hook_uuid: hook.deploy_hook_uuid,
    });
    expect(third.build_uuid).not.toBe(first.build_uuid);
    expect(third.already_exists).toBe(false);
    await builds.cancelBuild({ ...account, build_uuid: third.build_uuid });
    await builds.cancelBuild(at);
  },
);

test("an update replaces the name and branch, and a deleted hook no longer starts builds", async () => {
  const fixture = await connected();
  const hook = await builds.createDeployHook({
    ...account,
    script_name: fixture.script_tag,
    deploy_hook_name: "before",
    branch: "main",
  });
  const at = {
    ...account,
    script_name: fixture.script_tag,
    deploy_hook_uuid: hook.deploy_hook_uuid,
  };
  const updated = await builds.updateDeployHook({
    ...at,
    deploy_hook_name: "after",
    branch: "release",
  });
  expect(updated).toEqual({
    ...hook,
    deploy_hook_name: "after",
    branch: "release",
    modified_on: expect.any(String),
  });
  expectError(
    await failure(builds.updateDeployHook({ ...at, branch: "main" } as never)),
    CloudflareInvalidInputError,
    { code: "12002", status: 400, message: "Invalid request body" },
  );
  const deleted = await builds.deleteDeployHook(at);
  expect(deleted).toEqual({ ...updated, modified_on: expect.any(String) });
  expect(Date.parse(deleted.modified_on)).toBeGreaterThan(
    Date.parse(updated.modified_on),
  );
  for (const request of [
    () => builds.getDeployHook(at),
    () => builds.deleteDeployHook(at),
    () =>
      anonymous.triggerDeployHook({ deploy_hook_uuid: hook.deploy_hook_uuid }),
  ]) {
    expectError(await failure(request()), CloudflareNotFoundError, {
      code: "12000",
      status: 404,
      message: "Not found",
    });
  }
});

test("the trigger refuses a malformed hook ID and ignores a token", async () => {
  expectError(
    await failure(anonymous.triggerDeployHook({ deploy_hook_uuid: "x" })),
    CloudflareInvalidInputError,
    { code: "12003", status: 400, message: "Invalid path parameter" },
  );
  for (const client of [
    anonymous,
    new WorkersBuilds({ token: "a".repeat(40) }),
  ]) {
    expectError(
      await failure(
        client.triggerDeployHook({
          deploy_hook_uuid: "00000000-0000-4000-8000-000000000000",
        }),
      ),
      CloudflareNotFoundError,
      { code: "12000", status: 404, message: "Not found" },
    );
  }
});

test("a hook needs a name, a branch and a build configuration, and an update refuses another hook's name and an unknown hook", async () => {
  const fixture = await connected();
  const other = await source();
  const at = { ...account, script_name: fixture.script_tag };
  const body = { deploy_hook_name: "one", branch: "main" };
  const hook = await builds.createDeployHook({ ...at, ...body });
  await builds.createDeployHook({ ...at, ...body, deploy_hook_name: "two" });
  const { deploy_hook_uuid } = hook;
  for (const request of [
    () => builds.createDeployHook({ ...at, branch: "main" } as never),
    () => builds.createDeployHook({ ...at, deploy_hook_name: "x" } as never),
    () =>
      builds.updateDeployHook({
        ...at,
        deploy_hook_uuid,
        deploy_hook_name: "x",
      } as never),
  ]) {
    expectError(
      await failure(request()),
      CloudflareInvalidInputError,
      invalidBody,
    );
  }
  for (const branch of badBranches) {
    for (const request of [
      () => builds.createDeployHook({ ...at, deploy_hook_name: "x", branch }),
      () =>
        builds.updateDeployHook({
          ...at,
          deploy_hook_uuid,
          deploy_hook_name: "one",
          branch,
        }),
    ]) {
      expectError(
        await failure(request()),
        CloudflareInvalidInputError,
        invalidBody,
      );
    }
  }
  for (const script_name of [other.script_tag, "f".repeat(32)]) {
    expectError(
      await failure(
        builds.createDeployHook({ ...account, script_name, ...body }),
      ),
      CloudflareNotFoundError,
      {
        code: "12050",
        status: 404,
        message:
          "No build configuration exists for this Worker. Set up a build configuration before creating deploy hooks.",
      },
    );
  }
  expectError(
    await failure(
      builds.updateDeployHook({
        ...at,
        ...body,
        deploy_hook_uuid,
        deploy_hook_name: "two",
      }),
    ),
    CloudflareAlreadyExistsError,
    { code: "12049", status: 409 },
  );
  expect(await builds.getDeployHook({ ...at, deploy_hook_uuid })).toEqual(hook);
  expectError(
    await failure(
      builds.updateDeployHook({
        ...at,
        ...body,
        deploy_hook_uuid: "00000000-0000-4000-8000-000000000000",
      }),
    ),
    CloudflareNotFoundError,
    { code: "12000", status: 404, message: "Not found" },
  );
});
