import { expect, test } from "vitest";
import { account, billable, builds, buildOf, stopped } from "../helpers.ts";
import { fixture, githubWorker } from "../github.ts";

test.skipIf(!fixture)(
  "each path filter skips the pushes to a GitHub repository that change only other or excluded paths",
  billable,
  async () => {
    const { script_tag, branch, trigger, push } = await githubWorker();
    const started: string[] = [];
    for (const filters of [
      { path_includes: ["src/*"], path_excludes: [] },
      { path_includes: ["*"], path_excludes: ["docs/*"] },
    ]) {
      await builds.updateTrigger({
        ...account,
        trigger_uuid: trigger.trigger_uuid,
        ...filters,
      });
      const text = JSON.stringify(filters);
      await push(branch, { "docs/a.md": text });
      // The build of this later push shows that the one above started none.
      const commit = await push(branch, { "src/a.txt": text });
      const { build_uuid } = await buildOf(script_tag, commit);
      await stopped(build_uuid);
      started.unshift(commit);
    }
    const { result } = await builds.listBuilds({
      ...account,
      external_script_id: script_tag,
    });
    expect(result.map((b) => b.build_trigger_metadata.commit_hash)).toEqual(
      started,
    );
  },
);
