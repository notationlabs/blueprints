import { randomUUID } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { z } from "zod";
import {
  isExpired,
  result,
  type Times,
} from "../../../evidence-cache/shared/protocol.ts";

/** A result with the times of this machine's clock in place of ages. */
export type Unsent =
  | {
      status: "passed";
      path: string;
      fingerprint: string;
      times: Times;
      tests: { name: string; verifiedAt: string }[];
    }
  | { status: "failed"; path: string; times: Times };

export type Letter = { scope: string; results: Unsent[] };

/** Converts a result to the form that the cache accepts. */
export function toWire({ times, ...rest }: Unsent, now = Date.now()) {
  return result.parse({
    ...rest,
    age: {
      judged: Math.max(0, now - times.judged),
      observed: Math.max(0, now - times.observed),
    },
  });
}

const times = z.object({ judged: z.number(), observed: z.number() });
const letter = z.object({
  scope: z.string(),
  results: z.array(z.looseObject({ status: z.string(), times })),
});

/** The files that all the worktrees of this machine share. */
export const userCacheDirectory = () =>
  path.join(
    process.env.XDG_CACHE_HOME || path.join(os.homedir(), ".cache"),
    "notation-blueprints",
  );

/**
 * The results that the shared cache hasn't confirmed yet. They are kept outside
 * of the worktree, so that deleting it doesn't lose a failure that must still
 * reach the other machines.
 */
export function outbox(dir = path.join(userCacheDirectory(), "outbox")) {
  return {
    add(content: Letter) {
      fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
      const target = path.join(dir, `${randomUUID()}.json`);
      fs.writeFileSync(target + ".tmp", JSON.stringify(content), {
        mode: 0o600,
      });
      fs.renameSync(target + ".tmp", target);
    },
    /** Lists the letters, and removes those that expired or can't be read. */
    list() {
      if (!fs.existsSync(dir)) return [];
      return fs
        .readdirSync(dir)
        .filter((entry) => entry.endsWith(".json"))
        .flatMap((entry) => {
          const file = path.join(dir, entry);
          const remove = () => fs.rmSync(file, { force: true });
          let content: Letter | undefined;
          try {
            content = letter.parse(
              JSON.parse(fs.readFileSync(file, "utf8")),
            ) as Letter;
          } catch {}
          const now = Date.now();
          // A failure matters until the passes that it cancels have expired.
          const results = content?.results.filter(
            ({ times }) => !isExpired({ observed: times.judged }, now),
          );
          if (!results?.length) {
            remove();
            return [];
          }
          return [{ letter: { scope: content!.scope, results }, remove }];
        });
    },
  };
}
