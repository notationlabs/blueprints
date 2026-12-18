import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual } from "node:util";
import type { TestContext } from "vitest";
import { fingerprinter } from "../cli/lib/files/fingerprints.ts";
import type { Provenance } from "../cli/lib/files/runs.ts";

type Json = null | boolean | number | string | Json[] | { [key: string]: Json };

type Observation<T> = {
  /** `import.meta.url` of the module that defines the observation. */
  module: string;
  /**
   * What the observation depends on besides code, such as the account. Only a
   * hash of it is saved.
   */
  inputs: () => Json;
  /**
   * Calls the provider and returns its answers, which must survive JSON. Return
   * whole answers and leave every judgement to the test.
   */
  observe: () => Promise<T>;
};

type Saved = Provenance & { value: unknown };

const sha256 = (text: string) =>
  createHash("sha256").update(text).digest("hex");

// The newest observation with the key whose value is what was saved.
function find(dir: string, key: string, after: string) {
  if (!fs.existsSync(dir)) return;
  return fs
    .readdirSync(dir)
    .filter((entry) => entry.endsWith(".json"))
    .flatMap((entry): Saved[] => {
      try {
        return [JSON.parse(fs.readFileSync(path.join(dir, entry), "utf8"))];
      } catch {
        return [];
      }
    })
    .filter(
      (saved) =>
        saved.key === key &&
        saved.finishedAt > after &&
        saved.sha256 === sha256(JSON.stringify(saved.value)),
    )
    .sort((a, b) => a.finishedAt.localeCompare(b.finishedAt))
    .at(-1);
}

/**
 * Defines an observation of the provider that a test makes once and can then
 * judge again. Define it in a module of its own, apart from the assertions. In
 * a named run, a later batch reuses the observation until that module, what it
 * imports, the config or the inputs change.
 *
 * The returned function gives the test the observation, live or saved. An
 * observation is saved only if its fixtures were cleaned up, whether or not the
 * assertions passed.
 */
export function defineObservation<T>({
  module,
  inputs,
  observe,
}: Observation<T>) {
  const file = fileURLToPath(module);
  const name = path.relative(process.cwd(), file).split(path.sep).join("/");

  return async ({ task, onTestFinished }: TestContext): Promise<T> => {
    const meta = task.meta as { observations?: Provenance[] };
    const cite = (provenance: Provenance) =>
      (meta.observations ??= []).push(provenance);
    const key = sha256(
      JSON.stringify([fingerprinter()(file), sha256(JSON.stringify(inputs()))]),
    );
    // Set by `pok test --run`.
    const root = process.env.BLUEPRINTS_OBSERVATIONS;
    const dir = root && path.join(root, name.replace(/[^\w.-]/g, "_"));
    const saved =
      dir && find(dir, key, process.env.BLUEPRINTS_OBSERVE_AFTER ?? "");
    if (saved) {
      const { value, ...provenance } = saved;
      cite({ ...provenance, reused: true });
      return value as T;
    }

    // Hooks run in reverse order, so these surround the cleanup of the
    // fixtures that `observe` makes.
    let finished: Saved | undefined;
    let errorsBefore: number | undefined;
    const errors = () => task.result?.errors?.length ?? 0;
    onTestFinished(() => {
      if (!dir || !finished || errors() !== errorsBefore) return;
      fs.mkdirSync(dir, { recursive: true });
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
    const answer = await observe();
    const finishedAt = new Date().toISOString();
    onTestFinished(() => {
      errorsBefore = errors();
    });

    // The test judges the saved form on the live path too, so that a value
    // which JSON changes can't pass live and fail later, or the reverse.
    const text = JSON.stringify(answer);
    const value = text === undefined ? undefined : JSON.parse(text);
    if (!isDeepStrictEqual(value, answer))
      throw new Error(`The observation of ${name} does not survive JSON.`);
    const provenance: Provenance = {
      module: name,
      key,
      sha256: sha256(text),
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
