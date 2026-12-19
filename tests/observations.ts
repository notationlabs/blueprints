import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { TestContext } from "vitest";
import { isExpired } from "../evidence-cache/shared/protocol.ts";
import { environmentKey } from "../cli/lib/files/environment.ts";
import { fingerprinter } from "../cli/lib/files/fingerprints.ts";
import type { Provenance } from "../cli/lib/files/runs.ts";
import type { ObservationMeta } from "../cli/lib/files/tests.ts";
import { isShape, type Shape } from "./shapes.ts";

type Observation<T> = {
  /** `import.meta.url` of the module that defines the observation. */
  module: string;
  /**
   * The environment variables that identify the account, such as
   * `CLOUDFLARE_ACCOUNT_ID`. Only a hash of their values is saved.
   */
  environment: readonly [string, ...string[]];
  /** The facts to keep of what `observe` returns. The rest is never saved. */
  shape: Shape<T>;
  /** Calls the provider and returns its answers. */
  observe: () => Promise<unknown>;
};

type Saved = Provenance & { value: unknown };

const sha256 = (text: string) =>
  createHash("sha256").update(text).digest("hex");

function readAll(dir: string) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((entry) => entry.endsWith(".json"))
    .flatMap((entry): Saved[] => {
      try {
        return [JSON.parse(fs.readFileSync(path.join(dir, entry), "utf8"))];
      } catch {
        return [];
      }
    });
}

/**
 * Defines an observation of the provider that a test makes once and can then
 * judge again. Define it in a module of its own, apart from the assertions. In
 * a named run, a later batch reuses the observation until that module, what it
 * imports, the config or the account changes.
 *
 * The returned function gives the test the facts that the shape keeps, live or
 * saved. An observation is saved only if its fixtures were cleaned up, whether
 * or not the assertions passed. `pok test --replay` never calls `observe`.
 */
export function defineObservation<T>({
  module,
  environment,
  shape,
  observe,
}: Observation<T>) {
  if (!isShape(shape))
    throw new Error("Make the shape with the functions of tests/shapes.ts.");
  const file = fileURLToPath(module);
  const name = path.relative(process.cwd(), file).split(path.sep).join("/");

  return async ({ task, onTestFinished }: TestContext): Promise<T> => {
    const meta = task.meta as ObservationMeta;
    const cite = (provenance: Provenance) =>
      (meta.observations ??= []).push(provenance);
    const account = environmentKey(environment);
    if (!account) {
      meta.unjudged = true;
      throw new Error(`Set ${environment.join(", ")} to observe ${name}.`);
    }
    const key = sha256(JSON.stringify([fingerprinter()(file), account]));
    // `pok test --run` sets the directory.
    const root = process.env.BLUEPRINTS_OBSERVATIONS;
    const dir = root && path.join(root, name.replace(/[^\w.-]/g, "_"));
    const all = dir ? readAll(dir) : [];
    // `pok test` observes again for a file that is forced, or that has failed
    // since the observation.
    const perFile = process.env.BLUEPRINTS_OBSERVE_AFTER_FILES;
    const testFile = path
      .relative(process.cwd(), task.file.filepath)
      .split(path.sep)
      .join("/");
    const after = [
      process.env.BLUEPRINTS_OBSERVE_AFTER ?? "",
      (perFile && JSON.parse(perFile)[testFile]) || "",
    ].reduce((a, b) => (a > b ? a : b));
    const saved = all
      .filter(
        (entry) =>
          entry.key === key &&
          entry.finishedAt > after &&
          // A pass of an old observation couldn't be reused. A replay only asks
          // whether the assertions fit it.
          (!!process.env.BLUEPRINTS_REPLAY ||
            !isExpired(
              { observed: Date.parse(entry.startedAt) },
              Date.now(),
            )) &&
          entry.sha256 === sha256(JSON.stringify(entry.value)) &&
          shape.accepts(entry.value),
      )
      .sort((a, b) => a.finishedAt.localeCompare(b.finishedAt))
      .at(-1);
    if (saved) {
      const { value, ...provenance } = saved;
      cite({ ...provenance, reused: true });
      return value as T;
    }
    if (process.env.BLUEPRINTS_REPLAY) {
      meta.unjudged = true;
      throw new Error(
        `No saved observation of ${name} fits its current code, config and account. The run has ${all.length} that ${all.length === 1 ? "doesn't" : "don't"} fit.`,
      );
    }

    // Hooks run in reverse order, so these surround the cleanup of the
    // fixtures that `observe` makes.
    let finished: Saved | undefined;
    let errorsBefore: number | undefined;
    const errors = () => task.result?.errors?.length ?? 0;
    onTestFinished(() => {
      if (!dir || !finished || errors() !== errorsBefore) return;
      fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
      const target = path.join(
        dir,
        `${finished.finishedAt.replace(/\W/g, "")}-${finished.sha256.slice(0, 12)}.json`,
      );
      fs.writeFileSync(target + ".tmp", JSON.stringify(finished, null, 2), {
        mode: 0o600,
      });
      fs.renameSync(target + ".tmp", target);
    });
    const startedAt = new Date().toISOString();
    // The test judges what is saved on the live path too. An assertion that
    // needs more than the shape keeps then fails live and not only on replay.
    const value = shape.record(await observe());
    const finishedAt = new Date().toISOString();
    onTestFinished(() => {
      errorsBefore = errors();
    });
    const provenance: Provenance = {
      module: name,
      key,
      environment: { names: [...environment], key: account },
      sha256: sha256(JSON.stringify(value)),
      startedAt,
      finishedAt,
      observedBy: task.name,
      reused: false,
    };
    finished = { ...provenance, value };
    cite(provenance);
    return value;
  };
}
