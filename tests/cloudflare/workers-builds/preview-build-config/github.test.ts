import { expect, test } from "vitest";
import {
  account,
  billable,
  builds,
  sleep,
  stopped,
  until,
} from "../helpers.ts";
import { fixture, gh, githubWorker } from "../github.ts";

test.skipIf(!fixture)(
  "opening a GitHub pull request starts no build, builds of its branch have no pull_request, closing it keeps the Preview and deleting the branch deletes it",
  billable,
  async () => {
    const worker = await githubWorker({ previews_enabled: true });
    const at = { ...account, script_tag: worker.script_tag };
    const head = `${worker.branch}-pr`;
    const previews = async () => (await builds.listPreviews(at)).result;
    const first = await worker.push(head, { "a.txt": "1" });
    const [preview] = await until(previews, (found) => found.length > 0);
    const { preview_id } = preview!;
    const ofPreview = async () =>
      (await builds.listPreviewBuilds({ ...at, preview_id })).result;
    // The builds of exactly these commits, the latest first.
    const buildsOf = async (...commits: string[]) => {
      const [latest] = await until(
        ofPreview,
        (found) => found.length >= commits.length,
      );
      const done = await stopped(latest!.build_uuid);
      expect(done).toMatchObject({
        build_outcome: "success",
        pull_request: null,
      });
      expect(await ofPreview()).toMatchObject(
        commits.map((commit_hash) => ({
          build_trigger_metadata: {
            build_trigger_source: "push_event",
            commit_hash,
          },
          pull_request: null,
        })),
      );
    };
    await buildsOf(first);
    const url = await gh(
      ...["pr", "create", "-R", fixture!, "--base", worker.branch],
      ...["--head", head, "--title", "Test", "--body", "Test"],
    );
    await sleep(60_000);
    await buildsOf(first);
    const second = await worker.push(head, { "a.txt": "2" });
    await buildsOf(second, first);
    await gh("pr", "close", url);
    await sleep(30_000);
    expect(await previews()).toMatchObject([{ preview_id }]);
    const third = await worker.push(head, { "a.txt": "3" });
    await buildsOf(third, second, first);
    expect(await previews()).toMatchObject([{ preview_id }]);
    await worker.remove(head);
    await until(previews, (found) => found.length === 0);
  },
);
