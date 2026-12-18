import { values } from "../../../../blueprints/cloudflare/workers-builds/build.ts";
import { defineObservation } from "../../../observations.ts";
import {
  fields,
  flag,
  label,
  list,
  number,
  oneOf,
  time,
} from "../../../shapes.ts";
import { account, builds, connected, stopped } from "../helpers.ts";

/** A build that runs past its time limit, and every page of its logs. */
export const timedOutBuild = defineObservation({
  module: import.meta.url,
  environment: ["CLOUDFLARE_ACCOUNT_ID"],
  shape: fields({
    build: fields({
      build_outcome: oneOf(...values.build_outcome),
      initializing_on: time(),
      stopped_on: time(),
    }),
    pages: list(
      fields({
        truncated: flag(),
        lines: list(
          fields({
            at: number(),
            text: label({
              tick: /^tick/,
              "timed out": /^Build took too long and was timed out$/,
            }),
          }),
        ),
      }),
    ),
  }),
  async observe() {
    const fixture = await connected();
    await builds.updateWorkerBuildConfig({
      ...account,
      script_tag: fixture.script_tag,
      production_settings: {
        build_command:
          "for i in $(seq 1 90); do echo tick $i; sleep 30; done; echo finished",
      },
    });
    const { build_uuid } = await builds.createBuild({
      ...account,
      external_script_id: fixture.script_tag,
      branch: "main",
    });
    const build = await stopped(build_uuid, 45 * 60_000);
    const pages = [await builds.getBuildLogs({ ...account, build_uuid })];
    do {
      const { cursor } = pages.at(-1)!;
      pages.push(await builds.getBuildLogs({ ...account, build_uuid, cursor }));
    } while (pages.at(-1)!.lines.length > 0);
    return {
      build,
      pages: pages.map(({ truncated, lines }) => ({
        truncated,
        lines: (lines as [time: number, text: string][]).map(([at, text]) => ({
          at,
          text,
        })),
      })),
    };
  },
});
