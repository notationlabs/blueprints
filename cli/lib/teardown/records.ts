import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { readJson } from "../../utils/json.ts";
import { isAlive } from "../../utils/process.ts";
import type { Provider } from "../files/account.ts";
import { userCacheDirectory } from "../files/outbox.ts";
import { harmlessCalls } from "./other-resources.ts";
import type { Fields, Line, RecorderConfig } from "./recorder.mts";
import { type Resource, resources } from "./resources.ts";

/** A batch of live tests whose resources may still exist. */
export type Batch = {
  id: string;
  /** The ID of the local test lock that the batch ran under. */
  lock: string;
  pid: number;
  started: number;
  cwd: string;
  /** The keys of the accounts. Null for one that couldn't be confirmed. */
  accounts: Partial<Record<Provider, string | null>>;
  /** Whether Vitest finished, and with it the cleanup of the tests. */
  finished: boolean;
};

/** A resource that a batch made, or may have made, and didn't remove. */
export type Left = {
  resource: string;
  fields: Fields;
  at: number;
  region?: string;
  /** Whether the caller, and not the provider, chose what identifies it. */
  named: boolean;
  /** The call that made it. */
  call: string;
  /** For a call whose answer wasn't received, what can find its resource. */
  unanswered?: { label: Fields };
};

// Kept outside of the worktree, so that deleting it doesn't lose them.
const recordsDirectory = () => path.join(userCacheDirectory(), "teardown");

/** The modules from which the installed AWS clients inherit their `send`. */
function sdkClients() {
  const found = new Set<string>();
  for (const root of [".", ...fs.globSync("blueprints/aws/*")]) {
    const dir = path.join(root, "node_modules/@aws-sdk");
    if (!fs.existsSync(dir)) continue;
    // Bun's glob doesn't follow the links of pnpm.
    for (const name of fs.readdirSync(dir))
      if (name.startsWith("client-"))
        found.add(
          createRequire(
            fs.realpathSync(path.join(dir, name, "package.json")),
          ).resolve("@smithy/core/client"),
        );
  }
  return [...found];
}

export function recorderConfig(dir: string): RecorderConfig {
  const { resources: kinds, known } = resources();
  const collect = (key: "creates" | "deletes") =>
    Object.fromEntries(
      [...kinds.values()].flatMap((kind) =>
        Object.entries(kind[key]).map(([call, value]) => [
          call,
          {
            resource: kind.id,
            ...(key === "creates" ? value : { fields: value }),
          },
        ]),
      ),
    );
  return {
    dir,
    clients: sdkClients(),
    creates: collect("creates"),
    deletes: collect("deletes"),
    known: [...known, ...harmlessCalls],
  };
}

const fileOf = (id: string) => path.join(recordsDirectory(), id, "batch.json");

function save(batch: Batch) {
  const file = fileOf(batch.id);
  fs.writeFileSync(file + ".tmp", JSON.stringify(batch), { mode: 0o600 });
  fs.renameSync(file + ".tmp", file);
}

/**
 * Starts the record of a batch, before it takes any shared lock, so that a later
 * batch can always tell what this one left.
 */
export function startRecord(lock: string) {
  const batch: Batch = {
    id: randomUUID(),
    lock,
    pid: process.pid,
    started: performance.timeOrigin,
    cwd: process.cwd(),
    accounts: {},
    finished: false,
  };
  const dir = path.dirname(fileOf(batch.id));
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  save(batch);
  const { NODE_OPTIONS } = process.env;
  return {
    batch,
    /**
     * Names the providers whose shared locks the batch is about to take, so
     * that a teardown releases them if the batch crashes.
     */
    locking(providers: Provider[]) {
      for (const provider of providers) batch.accounts[provider] ??= null;
      save(batch);
    },
    /** Makes the Node processes that start from now on record their calls. */
    record(accounts: Batch["accounts"]) {
      batch.accounts = accounts;
      save(batch);
      const file = path.join(dir, "recorder.json");
      const config = recorderConfig(dir);
      if ("aws" in accounts && !config.clients.length)
        throw new Error(
          "Can't find the AWS clients, so what the tests make can't be recorded",
        );
      fs.writeFileSync(file, JSON.stringify(config));
      const module = pathToFileURL(
        path.resolve(import.meta.dirname, "recorder.mts"),
      );
      process.env.BLUEPRINTS_TEARDOWN = file;
      process.env.NODE_OPTIONS =
        `${NODE_OPTIONS ?? ""} --import=${module}`.trim();
    },
    stop(finished: boolean) {
      delete process.env.BLUEPRINTS_TEARDOWN;
      if (NODE_OPTIONS === undefined) delete process.env.NODE_OPTIONS;
      else process.env.NODE_OPTIONS = NODE_OPTIONS;
      batch.finished = finished;
      save(batch);
    },
  };
}

export const removeRecord = ({ id }: Batch) =>
  fs.rmSync(path.dirname(fileOf(id)), { recursive: true, force: true });

/** How long ago a process started, as `ps` prints it: `[[dd-]hh:]mm:ss`. */
export function elapsedMs(text: string) {
  const [time = "", days = "0"] = text.trim().split("-").reverse();
  const seconds = time
    .split(":")
    .reduce((total, part) => total * 60 + Number(part), 0);
  return (Number(days) * 86_400 + seconds) * 1000;
}

/** Whether the process still runs. Another one can have its ID since. */
function isRunning(pid: number, started: number) {
  if (!isAlive(pid)) return false;
  try {
    const elapsed = execFileSync("ps", ["-o", "etime=", "-p", String(pid)], {
      encoding: "utf8",
    });
    return Math.abs(Date.now() - elapsedMs(elapsed) - started) < 5000;
  } catch {
    return isAlive(pid);
  }
}

/** The batches of this machine that ended without removing their record. */
export function endedBatches(): Batch[] {
  const dir = recordsDirectory();
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((id) => fs.existsSync(fileOf(id)))
    .map((id): Batch => readJson(fileOf(id)))
    .filter(({ pid, started }) => !isRunning(pid, started));
}

const linesOf = (batch: Batch): Line[] =>
  fs
    .globSync(path.join(path.dirname(fileOf(batch.id)), "*.jsonl"))
    .flatMap((file) => fs.readFileSync(file, "utf8").split("\n"))
    .flatMap((line) => {
      try {
        return [JSON.parse(line)];
      } catch {
        // A process that stopped while it wrote a line didn't send the call.
        return [];
      }
    });

/** The test processes of a batch that still run, which can outlive it. */
export const runningProcesses = (batch: Batch) =>
  linesOf(batch).flatMap((line) =>
    line.type === "process" &&
    line.pid !== process.pid &&
    isRunning(line.pid, line.started)
      ? [line.pid]
      : [],
  );

/** Records that a teardown removed a resource, so that the next one skips it. */
export function recordRemoved(batch: Batch, { resource, fields }: Left) {
  const line: Line = {
    type: "deleted",
    at: Date.now(),
    resource,
    items: [fields],
  };
  fs.appendFileSync(
    path.join(path.dirname(fileOf(batch.id)), "removed.jsonl"),
    JSON.stringify(line) + "\n",
    { mode: 0o600 },
  );
}

/** Matches the names that only tests use. */
export const TEST_NAME = /(^|[^a-z0-9])bp[-_]/i;

const SCOPE = new Set(["account_id", "zone_id"]);
const values = (fields: Fields) =>
  Object.entries(fields)
    .filter(([name]) => !SCOPE.has(name))
    .map(([, value]) => value);

// Such a call also succeeds for a resource that existed before.
const UPSERT = /^(PUT|PATCH) |\.(Put|Attach|Create(Queue|Bucket))/;

type Entry = Left & { label: Fields };

const serviceOf = (id: string) => id.slice(0, id.lastIndexOf("/"));

/**
 * Reads what a batch left. A call that removes a resource can name it in another
 * way than the call that made it, such as by its name in place of its ID, so
 * their values are compared and not their fields.
 */
export function readLeft(
  batch: Batch,
  kinds: ReadonlyMap<string, Resource>,
  lines = linesOf(batch),
) {
  const made = new Map<string, Fields[]>();
  const refused = new Set<string>();
  const deleted: Extract<Line, { type: "deleted" }>[] = [];
  const unknown = new Set<string>();
  for (const line of lines) {
    if (line.type === "made") made.set(line.id, line.items);
    if (line.type === "refused") refused.add(line.id);
    if (line.type === "deleted") deleted.push(line);
    if (line.type === "unknown") unknown.add(line.call);
  }
  const deletionOf = ({ resource, fields, at, label }: Entry) => {
    const own = new Set([...values(fields), ...values(label)]);
    const size = (id: string) => kinds.get(id)?.identity.length ?? 0;
    return deleted.find(
      (call) =>
        call.at >= at &&
        // Removing a parent removes its children. Resources of other services
        // can have the same name.
        (call.resource === resource ||
          (serviceOf(call.resource) === serviceOf(resource) &&
            size(call.resource) < size(resource))) &&
        call.items.some((item) => {
          const names = values(item);
          return names.length > 0 && names.every((name) => own.has(name));
        }),
    );
  };
  const entries: Entry[] = [];
  for (const line of lines) {
    if (line.type !== "sent" || refused.has(line.id)) continue;
    const kind = kinds.get(line.resource);
    if (!kind) continue;
    const { call, resource, at, region, label = {} } = line;
    const items = made.get(line.id);
    const own = kind.identity.at(-1)!;
    const named = line.items.some((item) => own in item);
    for (const fields of items ?? (line.items.length ? line.items : [{}]))
      entries.push({
        resource,
        fields,
        at,
        region,
        named,
        label,
        call,
        unanswered: items ? undefined : { label },
      });
  }
  // A child can name its parent by an ID, while the test removed the parent by
  // its name.
  for (const entry of entries) {
    const { resource, fields } = entry;
    // Tests can use a name again, so only the time of this deletion counts.
    const deletion = deletionOf(entry);
    const identity = kinds
      .get(resource)!
      .identity.flatMap((name) =>
        fields[name] === undefined ? [] : [[name, fields[name]] as const],
      );
    if (deletion)
      deleted.push({
        ...deletion,
        resource,
        items: [Object.fromEntries(identity)],
      });
  }
  const left = new Map<string, Left>();
  for (const entry of entries) {
    const { resource, fields, label } = entry;
    // Without a way to remove it, the resource goes with its parent.
    if (kinds.get(resource)!.remove && !deletionOf(entry))
      left.set(JSON.stringify([resource, fields, label]), entry);
  }
  const own = new Set(
    entries.flatMap(({ call, fields }) =>
      UPSERT.test(call) ? [] : values(fields),
    ),
  );
  return {
    left: [...left.values()],
    unknown: [...unknown],
    /** Whether the tests made it, and didn't only write over it. */
    isOwn: ({ named, call, fields }: Left) =>
      !named ||
      !UPSERT.test(call) ||
      values(fields).some((value) => TEST_NAME.test(value) || own.has(value)),
  };
}
