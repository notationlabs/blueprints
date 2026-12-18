import { expect, test } from "vitest";
import {
  account,
  billable,
  builds,
  connected,
  project,
  stopped,
} from "../helpers.ts";

// Builds caches the dependencies only of a project that has a lockfile.
const withLockfile = {
  "package.json": JSON.stringify({
    name: "app",
    private: true,
    dependencies: { "is-number": "7.0.0" },
  }),
  "package-lock.json": JSON.stringify({
    name: "app",
    lockfileVersion: 3,
    requires: true,
    packages: {
      "": { name: "app", dependencies: { "is-number": "7.0.0" } },
      "node_modules/is-number": {
        version: "7.0.0",
        resolved: "https://registry.npmjs.org/is-number/-/is-number-7.0.0.tgz",
        integrity:
          "sha512-41Cifkg6e8TylSpdtTpeLVMqvSBEVzTttHvERD741+pnZ8ANv0004MRL43QKPDlK9cGvNp6NZWZUBlbGXYxxng==",
      },
    },
  }),
};

test(
  "a build of a project with a lockfile restores the dependencies that an earlier build cached, until a purge of the trigger's or the Worker's cache, and with caching off it neither restores nor caches them",
  billable,
  async () => {
    const fixture = await connected();
    const at = { ...account, script_tag: fixture.script_tag };
    const { trigger_uuid, build_caching_enabled } = fixture.trigger;
    expect(build_caching_enabled).toBe(true);
    await builds.updateWorkerBuildConfig({ ...at, auto_build_enabled: false });
    const build = async () => {
      const { build_uuid } = await builds.createBuild({
        ...account,
        external_script_id: fixture.script_tag,
        branch: "main",
      });
      expect((await stopped(build_uuid)).build_outcome).toBe("success");
      const { lines, truncated } = await builds.getBuildLogs({
        ...account,
        build_uuid,
      });
      expect(truncated).toBe(false);
      const log = JSON.stringify(lines);
      return {
        restored: log.includes("Dependencies restored from build cache"),
        cached: log.includes("Dependencies uploaded to build cache"),
        unsupported: log.includes("Build caching not supported"),
      };
    };
    const fresh = { restored: false, cached: true, unsupported: false };
    const reused = { restored: true, cached: false, unsupported: false };
    expect(await build()).toEqual({
      restored: false,
      cached: false,
      unsupported: true,
    });
    await fixture.push("main", {
      ...project(fixture.worker),
      ...withLockfile,
    });
    expect(await build()).toEqual(fresh);
    expect(await build()).toEqual(reused);
    await builds.purgeTriggerBuildCache({ ...account, trigger_uuid });
    expect(await build()).toEqual(fresh);
    expect(await build()).toEqual(reused);
    await builds.purgeWorkerBuildCache(at);
    expect(await build()).toEqual(fresh);
    await builds.updateWorkerBuildConfig({
      ...at,
      production_settings: { build_caching_enabled: false },
    });
    expect(await build()).toEqual({
      restored: false,
      cached: false,
      unsupported: false,
    });
  },
);
