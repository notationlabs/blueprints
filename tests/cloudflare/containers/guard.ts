import {
  call as send,
  type CallOptions,
  type CallRequest,
} from "../../../blueprints/cloudflare/transport.ts";

// The test account runs production container applications, and its
// registries and images serve them. Every Containers call of the tests goes
// through this module, which refuses a call that creates, changes or deletes
// something other than what the test file made. It throws before the request
// is sent.
//
// Vitest runs each test file in its own module context, so what a file made
// is recorded per file.

/** Thrown, before the request is sent, for a call that the guard refuses. */
export class GuardError extends Error {
  override name = "GuardError";
}

/** An application ID in the format of an ID that nothing has. */
export const missingId = "a0000000-0000-4000-8000-000000000000";

/** An application ID that isn't in the format of an ID. */
export const malformedId = "nope";

// The identifiers that a call may change or delete although the file didn't
// make them, because they name nothing.
const nothing = new Set([missingId, malformedId]);

// The application IDs and registry domains that the file's calls made.
const made = new Set<string>();

/** Whether a call of this test file made the application or registry `id`. */
export function wasMade(id: string): boolean {
  return made.has(id);
}

type Input = Record<string, unknown>;

type Rule = {
  // Throws when the call may not be made with the values of `input`, the
  // request's path parameters and the names of its body.
  check: (input: Input) => void | Promise<void>;
  // The identifiers of what a successful call made, from the input and the
  // answer's `result`.
  made?: (input: Input, result: unknown) => string[];
};

function madeHere(kind: string, id: unknown): void {
  if (typeof id === "string" && (made.has(id) || nothing.has(id))) return;
  throw new GuardError(
    `${kind} ${String(id)} wasn't made by this test file, so the tests may not change or delete it`,
  );
}

/** Throws unless `name` is the name of a test resource. */
export function assertTestName(kind: string, name: unknown): void {
  if (typeof name === "string" && name.startsWith("bp-")) return;
  throw new GuardError(`the ${kind} ${String(name)} isn't named bp-...`);
}

// A POST that tests a name that can't start with `bp-`: the empty name, or
// `bp-...` behind a leading dash or digit. It may not name a namespace, which
// it could take, or run an instance.
function isNameProbe(input: Input): boolean {
  const name = input.name;
  return (
    typeof name === "string" &&
    (name === "" || /^[-0-9]bp-/.test(name)) &&
    input.durable_objects === undefined &&
    input.max_instances === 0
  );
}

/**
 * The registry domains that the tests may configure: ECR domains of the AWS
 * account 000000000000, which no AWS account has, so that no production
 * system pulls from them. A registry's domain can't carry a `bp-` prefix.
 */
export const TEST_REGISTRY =
  /^000000000000\.dkr\.ecr\.[a-z0-9-]+\.amazonaws\.com$/;

// A test domain, or a domain under `.invalid`, which no host has, that a test
// sends to show a refusal.
const isTestDomain = (domain: string) =>
  TEST_REGISTRY.test(domain) || /(^|\.)invalid$/.test(domain);

const APPLICATIONS = "/accounts/{account_id}/containers/applications";
const APPLICATION = `${APPLICATIONS}/{application_id}`;
const REGISTRIES = "/accounts/{account_id}/containers/registries";
const REGISTRY = `${REGISTRIES}/{domain}`;

async function registryExists(input: Input, domain: string) {
  const answer = await send<{ result: { domain: string }[] | null }>(
    `GET ${REGISTRIES}`,
    { path: { account_id: input.account_id as string } },
  );
  return (answer.result ?? []).some((r) => r.domain === domain);
}

// The calls that change something, by name. A call that isn't a GET and
// isn't here is refused.
const rules: Record<string, Rule> = {
  // A new application changes nothing that exists, but it may take the
  // namespace that it names, so the tests name only `bp-` applications.
  [`POST ${APPLICATIONS}`]: {
    check: (input) => {
      if (isNameProbe(input)) return;
      assertTestName("application", input.name);
    },
    made: (_, result) => [(result as { id: string }).id],
  },
  [`PATCH ${APPLICATION}`]: {
    check: (input) => madeHere("application", input.application_id),
  },
  [`DELETE ${APPLICATION}`]: {
    check: (input) => madeHere("application", input.application_id),
  },
  [`POST ${APPLICATION}/rollouts`]: {
    check: (input) => madeHere("application", input.application_id),
  },
  // Wrangler's client has the calls that move a rollout through its steps
  // and that delete a rollout. They act on a rollout of the application.
  [`POST ${APPLICATION}/rollouts/{rollout_id}`]: {
    check: (input) => madeHere("application", input.application_id),
  },
  [`DELETE ${APPLICATION}/rollouts/{rollout_id}`]: {
    check: (input) => madeHere("application", input.application_id),
  },
  // A registry is identified by its domain. The tests configure only test
  // domains, and only one that the account doesn't have.
  [`POST ${REGISTRIES}`]: {
    check: async (input) => {
      const domain = input.domain;
      if (typeof domain !== "string" || !isTestDomain(domain)) {
        throw new GuardError(`${String(domain)} isn't a test registry domain`);
      }
      // A create of a registry that the file made shows what a second
      // create does.
      if (!made.has(domain) && (await registryExists(input, domain))) {
        throw new GuardError(`the account has the registry ${domain} already`);
      }
    },
    made: (input) => [input.domain as string],
  },
  [`DELETE ${REGISTRY}`]: {
    check: (input) => madeHere("registry", input.domain),
  },
  // Credentials for a registry change nothing that exists.
  [`POST ${REGISTRY}/credentials`]: { check: () => {} },
};

// Returns the rule of the call `name`, or undefined for a read. Throws when
// the call may not be made.
async function check(name: string, input: Input): Promise<Rule | undefined> {
  if (name.startsWith("GET ")) return undefined;
  const rule = rules[name];
  if (!rule) throw new GuardError(`the guard has no rule for ${name}`);
  await rule.check(input);
  return rule;
}

// The request's path parameters, with the names of its body when the body is
// an object, as a client's method takes them.
function inputOf(request: CallRequest): Input {
  const body = request.body;
  const names =
    typeof body === "object" && body !== null && !Array.isArray(body)
      ? (body as Input)
      : {};
  return { ...names, ...request.path };
}

function record(rule: Rule | undefined, input: Input, result: unknown): void {
  for (const id of rule?.made?.(input, result) ?? []) made.add(id);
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
  const input = inputOf(request);
  const rule = await check(name, input);
  const answer = await send<Output>(name, request, options);
  record(rule, input, (answer as { result?: unknown } | undefined)?.result);
  return answer;
}

// The key under which a client's method holds its call's identifier, such as
// `cloudflare DELETE /accounts/{account_id}/...`. See `clientMethod` in
// core/errors.ts.
const CALL = "@notation/blueprints-core/call/v1";

/**
 * Wraps a client so that the guard checks each of its methods. A method that
 * creates an application or a registry records what it made.
 */
export function guarded<T extends object>(client: T): T {
  return new Proxy(client, {
    get(target, key, receiver) {
      const value: unknown = Reflect.get(target, key, receiver);
      if (typeof value !== "function") return value;
      const id: unknown = (value as unknown as Record<string, unknown>)[CALL];
      if (typeof id !== "string") {
        return () => {
          throw new GuardError(
            `${String(key)} isn't a call that the guard knows`,
          );
        };
      }
      const name = id.replace(/^cloudflare /, "");
      const method = async (input: Input, options?: unknown) => {
        const rule = await check(name, input);
        const result = await value.call(target, input, options);
        record(rule, input, result);
        return result;
      };
      // Keeps the identifier, which `matchError` compares.
      return Object.defineProperty(method, CALL, { value: id });
    },
  });
}

/**
 * Throws unless the registry repository `repository`, such as
 * `<account>/bp-x`, is a test repository, which a request to the registry's
 * HTTP API that changes something may name.
 */
export function assertTestRepository(repository: string): void {
  const name = repository.split("/").slice(1).join("/");
  if (!name.startsWith("bp-")) {
    throw new GuardError(`the repository ${repository} isn't named bp-...`);
  }
}
