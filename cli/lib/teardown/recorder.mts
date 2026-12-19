// Node loads this module before every process of a live test batch, through
// NODE_OPTIONS, and runs it without a build. So its types must be erasable,
// and it can't import a module of the repo. It isn't a setup file of Vitest,
// since a change to the config would change the fingerprint of every test.
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

/**
 * Where the fields of a resource are in a call, best source first. A source is
 * a part of the request or the answer and a path in it, such as
 * `body:QueueName`, `path:account_id` or `out:result[].id`.
 */
export type Sources = Record<string, string[]>;

export type Fields = Record<string, string>;

export type Recorded = {
  resource: string;
  fields: Sources;
  /** The fields of the request by which a list can find the resource. */
  label?: Sources;
};

/** What the recorder records. The CLI writes it to a file for each batch. */
export type RecorderConfig = {
  /** The directory of the batch's records. */
  dir: string;
  /** The modules that the AWS SDK's clients get their `send` from. */
  clients: string[];
  creates: Record<string, Recorded>;
  deletes: Record<string, Recorded>;
  /** Calls that make nothing to remove, although they look as if they do. */
  known: string[];
};

/** A line of a record. Its values are the identifiers of resources only. */
export type Line =
  | { type: "process"; pid: number; started: number }
  | {
      /** Written before the call is sent. */
      type: "sent";
      call: string;
      id: string;
      at: number;
      region?: string;
      resource: string;
      items: Fields[];
      label?: Fields;
    }
  | { type: "made"; id: string; items: Fields[] }
  /** The provider refused the call, so it made nothing. */
  | { type: "refused"; id: string }
  | { type: "deleted"; at: number; resource: string; items: Fields[] }
  /** A call that may have made something that no rule can remove. */
  | { type: "unknown"; call: string; at: number };

type Parts = Record<string, unknown>;
type Fetch = (
  input: string | URL | Request,
  init?: RequestInit,
) => Promise<Response>;

// The container registry isn't a part of Cloudflare's API, so the templates of
// its calls start with its host.
const API = "https://api.cloudflare.com/client/v4/";
const REGISTRY = "https://registry.cloudflare.com/";
const TEST_NAME = /(^|[^a-z0-9])bp[-_]/i;
const MAKES =
  /^(Allocate|Copy|Create|Generate|Import|Issue|Publish|Register|Request|Run)[A-Z]/;

/** The values at a path, such as `result[].id`. */
function at(value: unknown, keys: string[]): unknown[] {
  const [key, ...rest] = keys;
  if (value === undefined || value === null) return [];
  if (key === undefined) return [value];
  // The blueprints write `[0]` where the tests of a call send a single entry.
  const name = key.replace(/\[0?\]$/, "");
  const list = name !== key;
  const next = name === "" || name === "$" ? value : (value as Parts)[name];
  if (!list) return at(next, rest);
  return Array.isArray(next) ? next.flatMap((entry) => at(entry, rest)) : [];
}

/**
 * Reads the resources that a call names. A call can name many, such as a
 * batch, in which case fields with one value belong to each of them.
 */
export function read(sources: Sources, parts: Parts): Fields[] {
  const columns = Object.entries(sources).flatMap(([field, list]) => {
    for (const source of list) {
      const colon = source.indexOf(":");
      const values = at(
        parts[source.slice(0, colon)],
        source.slice(colon + 1).split("."),
      ).filter((v) => ["string", "number", "boolean"].includes(typeof v));
      if (values.length) return [[field, values.map(String)] as const];
    }
    return [];
  });
  const count = Math.max(0, ...columns.map(([, values]) => values.length));
  return Array.from({ length: count }, (_, i) =>
    Object.fromEntries(
      columns.flatMap(([field, values]) => {
        const value = values.length === 1 ? values[0] : values[i];
        return value === undefined ? [] : [[field, value]];
      }),
    ),
  );
}

const matchers = new Map<string, RegExp>();

/** Finds the call of a template, such as `GET /user/tokens/{token_id}`. */
export function matchRequest(
  calls: Iterable<string>,
  method: string,
  pathname: string,
) {
  for (const call of calls) {
    const [verb, template] = call.split(" ");
    if (verb !== method || !template) continue;
    let matcher = matchers.get(template);
    if (!matcher) {
      const names = template.replace(/[.*+?^$()|[\]\\]/g, "\\$&");
      matcher = new RegExp(`^${names.replace(/\{(\w+)\}/g, "(?<$1>[^/]+)")}$`);
      matchers.set(template, matcher);
    }
    const found = matcher.exec(pathname);
    if (found)
      return {
        call,
        path: Object.fromEntries(
          Object.entries(found.groups ?? {}).map(([name, value]) => [
            name,
            decodeURIComponent(value),
          ]),
        ),
      };
  }
}

/** The part of a URL that a template matches. */
function targetOf(url: string) {
  const { pathname } = new URL(url);
  if (url.startsWith(API))
    return pathname.slice(new URL(API).pathname.length - 1);
  if (url.startsWith(REGISTRY)) return REGISTRY.slice(8, -1) + pathname;
}

function json(text: unknown): unknown {
  if (typeof text !== "string") return;
  try {
    return JSON.parse(text);
  } catch {
    return;
  }
}

export function recorder(
  config: RecorderConfig,
  write: (line: Line) => void,
  // Tests can replace the global clock.
  now: () => number = Date.now.bind(Date),
) {
  const known = new Set(config.known);

  /** Records a call before it is sent. Returns what records its outcome. */
  function sent(call: string, parts: Parts, region?: string) {
    const made = config.creates[call];
    const gone = config.deletes[call];
    if (!made && !gone) return;
    const id = randomUUID();
    if (made) {
      const label = read(made.label ?? {}, parts)[0];
      write({
        type: "sent",
        call,
        id,
        at: now(),
        region,
        resource: made.resource,
        items: read(made.fields, parts),
        // Other values could be shared with resources that no test made.
        label:
          label &&
          Object.fromEntries(
            Object.entries(label).filter(([, value]) => TEST_NAME.test(value)),
          ),
      });
    }
    return {
      answered(out: unknown) {
        if (made) {
          const items = read(made.fields, { ...parts, out });
          if (items.length) write({ type: "made", id, items });
        }
        if (gone)
          write({
            type: "deleted",
            at: now(),
            resource: gone.resource,
            items: read(gone.fields, parts),
          });
      },
      failed(status: number | undefined) {
        // After another failure, the provider may still have made it.
        if (made && status !== undefined && status >= 400 && status < 500)
          write({ type: "refused", id });
      },
    };
  }

  return {
    /** Wraps the `send` of the AWS SDK's clients. */
    send(original: (...args: any[]) => any) {
      return async function (this: any, command: any, ...rest: any[]) {
        const name = String(command?.constructor?.name).replace(/Command$/, "");
        const service = String(this.config?.serviceId ?? "")
          .toLowerCase()
          .replaceAll(" ", "-");
        const call = `${service}.${name}`;
        const region = config.creates[call] && (await this.config.region?.());
        const record = sent(call, { body: command.input }, region);
        try {
          const output = await original.call(this, command, ...rest);
          record?.answered(output);
          if (!record && MAKES.test(name) && !known.has(call))
            write({ type: "unknown", call, at: now() });
          return output;
        } catch (error) {
          record?.failed((error as any)?.$metadata?.httpStatusCode);
          throw error;
        }
      };
    },

    /** Wraps `fetch`, with which every Cloudflare client sends its requests. */
    fetch(original: Fetch): Fetch {
      return async (input, init) => {
        const request = input instanceof Request ? input : undefined;
        const url = request?.url ?? String(input);
        const method = (init?.method ?? request?.method ?? "GET").toUpperCase();
        const target = targetOf(url);
        if (!target || method === "GET" || method === "HEAD")
          return original(input, init);
        const match =
          matchRequest(Object.keys(config.creates), method, target) ??
          matchRequest(Object.keys(config.deletes), method, target);
        const record =
          match &&
          sent(match.call, {
            path: match.path,
            query: Object.fromEntries(new URL(url).searchParams),
            header: Object.fromEntries(
              new Headers(init?.headers ?? request?.headers),
            ),
            body: json(init?.body),
          });
        const response = await original(input, init);
        if (record) {
          if (response.ok) record.answered(json(await response.clone().text()));
          else record.failed(response.status);
        } else if (
          method === "POST" &&
          target.startsWith("/") &&
          response.ok &&
          !matchRequest(known, method, target)
        )
          write({
            type: "unknown",
            // Some paths have an ID that works as a secret.
            call: `POST ${target.replace(/[^/]*\d[^/]*/g, "*")}`,
            at: now(),
          });
        return response;
      };
    },
  };
}

function install(file: string) {
  const config: RecorderConfig = JSON.parse(fs.readFileSync(file, "utf8"));
  const target = path.join(config.dir, `${process.pid}-${randomUUID()}.jsonl`);
  // A write that fails also fails the call, so that a test can't make a
  // resource that no record names.
  const write = (line: Line) =>
    fs.appendFileSync(target, JSON.stringify(line) + "\n", { mode: 0o600 });
  // A teardown waits for this process, as it may still make resources.
  write({
    type: "process",
    pid: process.pid,
    started: performance.timeOrigin,
  });
  const { send, fetch } = recorder(config, write);
  for (const client of config.clients) {
    const { prototype } = createRequire(client)(client).Client;
    prototype.send = send(prototype.send);
  }
  globalThis.fetch = fetch(globalThis.fetch) as typeof globalThis.fetch;
}

if (process.env.BLUEPRINTS_TEARDOWN) install(process.env.BLUEPRINTS_TEARDOWN);
