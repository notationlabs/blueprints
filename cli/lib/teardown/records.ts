import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { readJson } from "../../utils/json.ts";
import { isAlive } from "../../utils/process.ts";
import type { Accounts } from "../files/account.ts";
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
  accounts: Accounts;
  /** Whether its test processes were told to record their calls. */
  recording: boolean;
  /** Whether Vitest finished, and with it the cleanup of the tests. */
  finished: boolean;
};

/** A resource that a batch made, or may have made, and didn't remove. */
export type Left = {
  resource: string;
  fields: Fields;
  at: number;
  region?: string;
  /** The call that made it. */
  call: string;
  /** Whether the provider answered the call. */
  answered: boolean;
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
            fields: value,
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
    recording: false,
    finished: false,
  };
  const dir = path.dirname(fileOf(batch.id));
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  save(batch);
  const { NODE_OPTIONS } = process.env;
  return {
    batch,
    /**
     * Names the accounts that the batch is about to lock, so that a teardown
     * releases them if the batch crashes.
     */
    locking(accounts: Accounts) {
      batch.accounts = accounts;
      save(batch);
    },
    /** Makes the Node processes that start from now on record their calls. */
    start() {
      const file = path.join(dir, "recorder.json");
      const config = recorderConfig(dir);
      if (batch.accounts.aws && !config.clients.length)
        throw new Error(
          "Can't find the AWS clients, so what the tests make can't be recorded",
        );
      fs.writeFileSync(file, JSON.stringify(config));
      batch.recording = true;
      save(batch);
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

/**
 * The IDs of a batch's test processes that still run, as they can outlive it.
 * Undefined when no process recorded its calls.
 */
export function runningProcesses(batch: Batch) {
  const processes = linesOf(batch).filter((line) => line.type === "process");
  if (!processes.length) return;
  return processes
    .filter(
      ({ pid, started }) => pid !== process.pid && isRunning(pid, started),
    )
    .map(({ pid }) => pid);
}

function append(batch: Batch, lines: Line[]) {
  fs.appendFileSync(
    path.join(path.dirname(fileOf(batch.id)), "teardown.jsonl"),
    lines.map((line) => JSON.stringify(line) + "\n").join(""),
    { mode: 0o600 },
  );
}

/** Records that a teardown removed a resource, so that the next one skips it. */
export const recordRemoved = (batch: Batch, { resource, fields }: Left) =>
  append(batch, [
    { type: "deleted", at: Date.now(), resource, items: [fields] },
  ]);

/** Records a resource that a teardown found. */
export function recordFound(batch: Batch, { resource, fields, ...left }: Left) {
  const { call, at, region } = left;
  const id = randomUUID();
  const items = [fields];
  append(batch, [
    { type: "sent", call, id, at, region, resource, items },
    { type: "made", id, items },
  ]);
}

// A name that only tests use.
const TEST_NAME = /(^|[^a-z0-9])bp[-_]/i;

// Such a call also succeeds for a resource that existed before.
const UPSERT = /^(PUT|PATCH) |\.(Put|Create(Queue|Bucket))/;

const SCOPE = new Set(["account_id", "zone_id"]);
const values = (fields: Fields) =>
  Object.entries(fields)
    .filter(([name]) => !SCOPE.has(name))
    .map(([, value]) => value);

/**
 * Whether a resource is certainly one that the tests made. After an upsert, or
 * a call without an answer, only a name of the tests shows that.
 */
export const isCertain = ({ call, answered, fields }: Left) =>
  (answered && !UPSERT.test(call)) ||
  values(fields).some((value) => TEST_NAME.test(value));

/**
 * Reads what a batch left. A call that removes a resource can name it by fewer
 * fields than the call that made it.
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
  // A resource such as the hold of a zone has no other name than its scope.
  const names = (resource: string, fields: Fields) => {
    const own = fields[kinds.get(resource)!.identity.at(-1)!];
    return [...values(fields), ...(own === undefined ? [] : [own])];
  };
  const isDeleted = ({ resource, fields, at }: Left) => {
    const own = new Set(names(resource, fields));
    return deleted.some(
      (call) =>
        call.resource === resource &&
        call.at >= at &&
        call.items.some((item) => {
          const named = names(resource, item);
          return named.length > 0 && named.every((name) => own.has(name));
        }),
    );
  };
  const left = new Map<string, Left>();
  for (const line of lines) {
    if (line.type !== "sent" || refused.has(line.id)) continue;
    // Without a way to remove it, the resource goes with its parent.
    if (!kinds.get(line.resource)?.remove) continue;
    const { call, resource, at, region } = line;
    const answer = made.get(line.id);
    const items = answer ?? (line.items.length ? line.items : [{}]);
    for (const fields of items) {
      // A batch call can succeed without making a resource.
      if (answer && !names(resource, fields).length) continue;
      const entry = { resource, fields, at, region, call, answered: !!answer };
      if (!isDeleted(entry))
        left.set(JSON.stringify([resource, fields]), entry);
    }
  }
  return { left: [...left.values()], unknown: [...unknown] };
}
