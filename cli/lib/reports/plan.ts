import fs from "node:fs";
import path from "node:path";
import {
  isExpired,
  LIFETIME_MS,
} from "../../../evidence-cache/shared/protocol.ts";
import { localAccount } from "../files/account.ts";
import type { ClientParts } from "../files/client-parts.ts";
import { type Inputs, inputReader } from "../files/fingerprints.ts";
import { partition, type Run, sameAccount } from "../files/runs.ts";

type MethodChange = {
  /** The identifier of the method's call, as the run's `calls` have it. */
  call: string;
  text: string;
};

/** A reason why a test file runs instead of being reused. */
type Cause = {
  text: string;
  /** Set when the cause is a change of only some methods of a client. */
  methods?: MethodChange[];
};

export type FilePlan = {
  file: string;
  /**
   * The choice of {@link partition}. The causes only explain it, so nothing
   * may infer it from them.
   */
  reused: boolean;
  /** Whether the reused pass is of another run, from the shared cache. */
  shared?: boolean;
  /** Why the file runs, with at least one cause. Empty when it is reused. */
  causes: Cause[];
  /** The client methods that its last pass called, when all are known. */
  calls?: string[];
  /**
   * Whether method-level reuse would skip the file although it runs: only
   * client methods that it didn't call have changed.
   */
  skippable: boolean;
};

const day = (time: number) => new Date(time).toISOString().slice(0, 10);
const unique = <T>(items: T[]) => [...new Set(items)];
const plural = (count: number, noun: string) =>
  `${count} ${noun}${count === 1 ? "" : "s"}`;
const some = (items: string[], limit = 3) =>
  items.length > limit
    ? `${items.slice(0, limit).join(", ")} and ${items.length - limit} more`
    : items.join(", ");

function methodChanges(before: ClientParts, after: ClientParts) {
  return unique([
    ...Object.keys(before.methods),
    ...Object.keys(after.methods),
  ]).flatMap((call): MethodChange[] => {
    const [old, now] = [before.methods[call], after.methods[call]];
    if (!old) return [{ call, text: `${now!.name} added` }];
    if (!now) return [{ call, text: `${old.name} removed` }];
    const changed = [
      ...(old.request !== now.request || old.name !== now.name
        ? [now.name]
        : []),
      ...(old.errors !== now.errors ? [`errors of ${now.name}`] : []),
    ];
    return changed.length ? [{ call, text: changed.join(" and ") }] : [];
  });
}

function inputCauses(file: string, run: Run, now: Inputs): Cause[] {
  const before = run.inputs?.[file];
  if (!before)
    return [{ text: "its inputs changed, or weren't saved in detail" }];
  const causes: Cause[] = Object.keys({ ...before.flags, ...now.flags })
    .filter((flag) => !!before.flags[flag] !== !!now.flags[flag])
    .map((flag) => ({
      text: `it last passed ${before.flags[flag] ? "with" : "without"} --${flag}`,
    }));
  // The test file comes first, so that files with the same causes are grouped.
  for (const input of unique([
    file,
    ...Object.keys(now.files),
    ...Object.keys(before.files),
  ])) {
    const [old, hash] = [before.files[input], now.files[input]];
    if (old === hash) continue;
    if (input === file) {
      causes.push({ text: "the test file changed" });
      continue;
    }
    if (!old || !hash) {
      causes.push({
        text: `${input} is ${old ? "no longer" : "now"} one of its inputs`,
      });
      continue;
    }
    const parts = [run.clients?.[old], now.clients[hash]] as const;
    const methods =
      parts[0] && parts[1] && parts[0].shared === parts[1].shared
        ? methodChanges(parts[0], parts[1])
        : [];
    causes.push(
      methods.length
        ? {
            text: `${input} changed`,
            methods,
          }
        : { text: `${input} changed` },
    );
  }
  return causes;
}

/**
 * Explains which test files a batch of the run executes or reuses. The choice
 * itself is that of {@link partition}.
 */
export function planBatch(
  run: Run | undefined,
  inputs: Map<string, Inputs>,
  forced: ReadonlySet<string> = new Set(),
): FilePlan[] {
  const reused = new Set(
    partition(
      run,
      new Map(
        [...inputs].map(([file, { fingerprint }]) => [file, fingerprint]),
      ),
      forced,
    ).reused,
  );
  return [...inputs].map(([file, now]): FilePlan => {
    const calls = run?.calls?.[file];
    const result = run?.results?.[file];
    if (reused.has(file))
      return {
        file,
        reused: true,
        shared: result?.shared,
        causes: [],
        calls,
        skippable: false,
      };
    const causes: Cause[] = [];
    if (forced.has(file)) causes.push({ text: "forced" });
    else if (run?.failed.includes(file))
      causes.push({ text: "it failed in its last batch" });
    else if (result?.status === "failed" && result.shared)
      causes.push({
        text: `it failed in another run on ${day(result.judged)}, after its last pass here`,
      });
    else if (!run?.fingerprints?.[file])
      causes.push({ text: "the run has no reusable pass of it" });
    else {
      if (run.fingerprints[file] !== now.fingerprint)
        causes.push(...inputCauses(file, run, now));
      if (!sameAccount(run.observations?.[file]))
        causes.push({ text: "its observation is of another account" });
      if (!result)
        causes.push({
          text: "the run doesn't say when it passed, or against which account",
        });
      else {
        if (result.account !== localAccount(file))
          causes.push({
            text: "it passed against another account, region or test setup",
          });
        if (isExpired(result, Date.now()))
          causes.push({
            text: `its pass is more than ${LIFETIME_MS / 86_400_000} days old`,
          });
      }
    }
    // Such as a flag that is false now and was absent before, which changes
    // the fingerprint but is no difference to name.
    if (!causes.length)
      causes.push({ text: "its fingerprint changed for an unknown reason" });
    return {
      file,
      reused: false,
      causes,
      calls,
      skippable:
        calls !== undefined &&
        causes.every(({ methods }) =>
          methods?.every(({ call }) => !calls.includes(call)),
        ),
    };
  });
}

const describe = ({ text, methods }: Cause) =>
  methods ? `${text} (${some(methods.map((m) => m.text))})` : text;

/** The files that share the same causes, the largest group first. */
export function groupByCause(files: FilePlan[]) {
  const groups = Map.groupBy(files, ({ causes }) =>
    causes.map(describe).join("; "),
  );
  return [...groups]
    .map(([why, group]) => ({ why, files: group.map(({ file }) => file) }))
    .sort((a, b) => b.files.length - a.files.length);
}

/** Says in a few lines how many files run, and why. */
export function planSummary(name: string, plan: FilePlan[]) {
  const execute = plan.filter(({ reused }) => !reused);
  const reused = plan.length - execute.length;
  const shared = plan.filter(({ shared }) => shared).length;
  const skippable = execute.filter(({ skippable }) => skippable).length;
  return [
    `${name}: ${plural(execute.length, "file")} to run, ${reused} reused${reused ? " (unchanged since they passed)" : ""}`,
    ...groupByCause(execute).map(
      ({ why, files }) =>
        `  ${files.length === 1 ? files[0] : `${files.length} files`}: ${why}`,
    ),
    ...(shared
      ? [`  ${shared} of the reused files passed in another run.`]
      : []),
    ...(skippable
      ? [
          `  Method-level reuse would skip ${skippable} of them. It is only reported for now, so they still run.`,
        ]
      : []),
  ].join("\n");
}

/** Lists every file with all of its causes. */
export function planDetails(run: Run | undefined, plan: FilePlan[]) {
  return plan
    .flatMap(({ file, reused, shared, causes, calls, skippable }) => {
      if (reused) {
        const dates = unique(
          (run?.passed ?? [])
            .filter((test) => test.path === file)
            .map((test) => test.verifiedAt),
        ).sort();
        return [
          `reuse ${file} (unchanged since it passed${dates.length ? `, verified ${dates.join(", ")}` : ""}${shared ? ", in another run" : ""})`,
        ];
      }
      return [
        `run   ${file}${skippable ? " (method-level reuse would skip it)" : ""}`,
        ...causes.flatMap(({ text, methods = [] }) => [
          `        ${text}`,
          ...methods.map(({ call, text }) => {
            const known = calls?.includes(call) ? "called" : "not called";
            return `          ${text} (${calls ? known : "calls unknown"})`;
          }),
        ]),
      ];
    })
    .join("\n");
}

/**
 * Finds the files whose passes in the run no longer show what the current code
 * does, with the reasons.
 */
export function outdated(run: Run, files: string[]): FilePlan[] {
  const read = inputReader();
  const gone: FilePlan[] = [];
  const inputs = new Map<string, Inputs>();
  for (const file of unique(files)) {
    if (!fs.existsSync(path.resolve(file))) {
      gone.push({
        file,
        reused: false,
        causes: [{ text: "the test file no longer exists" }],
        skippable: false,
      });
      continue;
    }
    // A run can have batches with different flags, and an older run doesn't
    // say which flags a file passed with.
    const flags = run.inputs?.[file]
      ? [run.inputs[file].flags]
      : [false, true].flatMap((slow) =>
          [false, true].map((cost) => ({ slow, cost })),
        );
    const options = flags.map((f) => read(file, f));
    inputs.set(
      file,
      options.find((o) => o.fingerprint === run.fingerprints?.[file]) ??
        options[0]!,
    );
  }
  // The account only matters for a new batch, and may not be set here.
  const results = Object.fromEntries(
    Object.entries(run.results ?? {}).map(([file, result]) => [
      file,
      { ...result, account: localAccount(file) },
    ]),
  );
  return [
    ...gone,
    ...planBatch(
      { ...run, failed: [], observations: {}, results },
      inputs,
    ).filter(({ reused }) => !reused),
  ];
}

/**
 * Finds the listed file that each of `names` means, which is its path or a
 * part of it that no other listed file has.
 */
export function resolveFiles(names: string[], listed: string[]) {
  return unique(
    names.map((name) => {
      const given = name.replace(/^\.\//, "");
      const matches = listed.includes(given)
        ? [given]
        : listed.filter((file) => file.includes(given));
      if (matches.length === 1) return matches[0]!;
      throw new Error(
        matches.length
          ? `--force-file ${name} matches several files. Give more of the path:\n${matches.map((f) => "  " + f).join("\n")}`
          : `--force-file ${name} matches none of the selected files.`,
      );
    }),
  );
}
