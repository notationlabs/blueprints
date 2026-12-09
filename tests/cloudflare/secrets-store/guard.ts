import { SecretsStore } from "../../../blueprints/cloudflare/secrets-store.ts";
import {
  call as send,
  type CallOptions,
  type CallRequest,
} from "../../../blueprints/cloudflare/transport.ts";

// The test account's only store holds secrets that production systems use.
// Every Secrets Store call of the tests goes through this module, which
// refuses a call that creates, changes or deletes something other than what
// the test file made. It throws before the request is sent.
//
// Vitest runs each test file in its own module context, so what a file made
// is recorded per file.

/** Thrown, before the request is sent, for a call that the guard refuses. */
export class GuardError extends Error {
  override name = "GuardError";
}

/** An ID in the format of a store's or a secret's that nothing has. */
export const missingId = "0".repeat(32);

/** A store ID that isn't in the format of an ID, so that nothing has it. */
export const malformedId = "nope";

// The IDs that a call may change or delete although the file didn't make
// them, because they name nothing.
const nothing = new Set([missingId, malformedId]);

// The IDs of the stores and secrets that the file's calls made.
const made = new Set<string>();

// The account's store, which the tests may add secrets to, but not change or
// delete. `theStore` in helpers.ts sets it.
let accountStore: string | undefined;

/** Records `id` as the account's store, which the tests may add secrets to. */
export function setAccountStore(id: string): void {
  accountStore = id;
}

/** Whether a call of this test file made the store or secret `id`. */
export function wasMade(id: string): boolean {
  return made.has(id);
}

type Path = Record<string, unknown>;

type Rule = {
  // Throws when the call may not be made with the values of `input`, the
  // request's path parameters and the names of its body.
  check: (input: Path) => void;
  // The IDs of what a successful call made, from its answer's `result`.
  made?: (result: unknown) => string[];
};

function madeHere(kind: string, id: unknown): void {
  if (typeof id === "string" && (made.has(id) || nothing.has(id))) return;
  throw new GuardError(
    `${kind} ${String(id)} wasn't made by this test file, so the tests may not change or delete it`,
  );
}

const STORES = "/accounts/{account_id}/secrets_store/stores";
const STORE = `${STORES}/{store_id}`;
const SECRETS = `${STORE}/secrets`;
const SECRET = `${SECRETS}/{secret_id}`;

// A store that the tests may add secrets to.
function mayAddTo(id: unknown): void {
  if (id !== undefined && id === accountStore) return;
  madeHere("store", id);
}

// A secret that the tests may change, delete or copy.
function secretMadeHere(path: Path): void {
  mayAddTo(path.store_id);
  madeHere("secret", path.secret_id);
}

// The calls that change something, by name. A call that isn't a GET and
// isn't here is refused.
const rules: Record<string, Rule> = {
  // A new store changes nothing that exists.
  [`POST ${STORES}`]: {
    check: () => {},
    made: (result) => [(result as { id: string }).id],
  },
  [`DELETE ${STORE}`]: { check: (path) => madeHere("store", path.store_id) },
  // The answer's `result` is the list of new secrets, or null for an empty
  // list.
  [`POST ${SECRETS}`]: {
    check: (path) => mayAddTo(path.store_id),
    made: (result) =>
      Array.isArray(result) ? result.map((s: { id: string }) => s.id) : [],
  },
  // A delete of many secrets names them in `ids`. A request without IDs is
  // refused, since what Cloudflare does with it isn't known.
  [`DELETE ${SECRETS}`]: {
    check: (input) => {
      mayAddTo(input.store_id);
      const ids = input.ids;
      if (!Array.isArray(ids) || ids.length === 0) {
        throw new GuardError("a delete of secrets needs a list of IDs");
      }
      for (const id of ids) madeHere("secret", id);
    },
  },
  [`PATCH ${SECRET}`]: { check: secretMadeHere },
  [`DELETE ${SECRET}`]: { check: secretMadeHere },
  [`POST ${SECRET}/duplicate`]: {
    check: secretMadeHere,
    made: (result) => [(result as { id: string }).id],
  },
};

// Returns the rule of the call `name`, or undefined for a read. Throws when
// the call may not be made.
function check(name: string, input: Path): Rule | undefined {
  if (name.startsWith("GET ")) return undefined;
  const rule = rules[name];
  if (!rule) throw new GuardError(`the guard has no rule for ${name}`);
  rule.check(input);
  return rule;
}

// The request's path parameters, with the names of its body when the body is
// an object, as a client's method takes them.
function inputOf(request: CallRequest): Path {
  const body = request.body;
  const names =
    typeof body === "object" && body !== null && !Array.isArray(body)
      ? (body as Path)
      : {};
  return { ...names, ...request.path };
}

function record(rule: Rule | undefined, result: unknown): void {
  for (const id of rule?.made?.(result) ?? []) made.add(id);
}

// The key under which a client's method holds its call's identifier, such as
// `cloudflare DELETE /accounts/{account_id}/...`. See `clientMethod` in
// core/errors.ts.
const CALL = "@notation/blueprints-core/call/v1";

/**
 * Makes a Secrets Store client whose methods the guard checks. A method that
 * creates a store or a secret records what it made.
 */
export function client(
  options?: ConstructorParameters<typeof SecretsStore>[0],
): SecretsStore {
  return new Proxy(new SecretsStore(options), {
    get(target, key, receiver) {
      const value = Reflect.get(target, key, receiver);
      if (typeof value !== "function") return value;
      const id: unknown = value[CALL];
      if (typeof id !== "string") {
        return () => {
          throw new GuardError(
            `${String(key)} isn't a call that the guard knows`,
          );
        };
      }
      const name = id.replace(/^cloudflare /, "");
      const method = async (input: Path, options?: unknown) => {
        const rule = check(name, input);
        const result = await value.call(target, input, options);
        record(rule, result);
        return result;
      };
      // Keeps the identifier, which `matchError` compares.
      return Object.defineProperty(method, CALL, { value: id });
    },
  });
}

/**
 * Makes the call `name` with the transport's `call`, which returns the whole
 * answer, once the guard allows it.
 */
export async function call<Output>(
  name: string,
  request: CallRequest = {},
  options: CallOptions = {},
): Promise<Output> {
  const rule = check(name, inputOf(request));
  const answer = await send<Output>(name, request, options);
  record(rule, (answer as { result?: unknown } | undefined)?.result);
  return answer;
}

/**
 * Makes the call `name` with fetch, once the guard allows it, and returns the
 * answer's HTTP status, which the transport's `call` doesn't return, with its
 * JSON body.
 */
export async function fetchWithStatus(
  name: string,
  path: Record<string, string>,
): Promise<{ status: number; body: unknown }> {
  const rule = check(name, path);
  const [method, template] = name.split(" ") as [string, string];
  const url = template.replace(/\{(\w+)\}/g, (_, key: string) => {
    const value = path[key];
    if (value === undefined) throw new Error(`no value for ${key}`);
    return encodeURIComponent(value);
  });
  const response = await fetch(`https://api.cloudflare.com/client/v4${url}`, {
    method,
    headers: { authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}` },
  });
  const body: unknown = await response.json();
  if (response.ok) record(rule, (body as { result?: unknown }).result);
  return { status: response.status, body };
}
