import { randomBytes } from "node:crypto";
import { Resolver } from "node:dns/promises";
import https from "node:https";
import { setTimeout as sleep } from "node:timers/promises";
import { expect } from "vitest";
import {
  Access,
  type CreateApplicationInput,
  type CreatePolicyInput,
} from "../../../blueprints/cloudflare/access.ts";
import {
  call,
  CloudflareError,
} from "../../../blueprints/cloudflare/transport.ts";
import { accountId, failure, settle } from "../helpers.ts";

export { accountId, errorsOf, failure, settle } from "../helpers.ts";

export const access = new Access();
export const zoneId = process.env.CLOUDFLARE_TEST_ZONE_ID!;
export const zoneName = process.env.CLOUDFLARE_TEST_ZONE_NAME!;
export const otherZoneId = process.env.CLOUDFLARE_TEST_OTHER_ZONE_ID!;
export const otherZoneName = process.env.CLOUDFLARE_TEST_OTHER_ZONE_NAME!;
export const account_id = accountId;
export const zone_id = zoneId;

/** The ID of no resource. */
export const nobody = "00000000-0000-4000-8000-000000000000";

// Every resource that a test file creates has a name with this prefix, so that
// a file that stops before its cleanup leaves resources that can be found.
export const run = `bp-acc-${randomBytes(4).toString("hex")}`;
let count = 0;
export const unique = (label: string) => `${run}-${label}-${++count}`;
export const hostname = (label: string, zone = zoneName) =>
  `${unique(label)}.${zone}`;

export const everyone = [{ everyone: {} }];

type ApplicationInput = Partial<Omit<CreateApplicationInput, "account_id">>;
type PolicyInput = Partial<Omit<CreatePolicyInput, "account_id">>;

const cleanups: (() => Promise<unknown>)[] = [];
/** Registers a cleanup. The last one registered runs first. */
export const onCleanup = (cleanup: () => Promise<unknown>) =>
  cleanups.push(cleanup);

/** Accepts that the resource of a DELETE no longer exists. */
export const gone = (promise: Promise<unknown>) =>
  promise.catch((error: unknown) => {
    if (!(error instanceof CloudflareError) || error.status !== 404)
      throw error;
  });

export const track = {
  application: (app_id: string) => applications.add(app_id),
  policy: (policy_id: string) =>
    onCleanup(() => gone(access.deletePolicy({ account_id, policy_id }))),
};

/**
 * Deletes the applications that the tests made, runs every cleanup, then fails
 * if one failed or a resource is left.
 */
export async function cleanUp() {
  const failures: unknown[] = [];
  // A policy can't be deleted while an application has it.
  await deleteApplications().catch((error: unknown) => failures.push(error));
  for (const cleanup of cleanups.splice(0).reverse()) {
    await cleanup().catch((error: unknown) => failures.push(error));
  }
  const left = [
    ...(await access.listApplications({ account_id })).result,
    ...(await access.listPolicies({ account_id, per_page: 1000 })).result,
  ].filter((r) => r.name?.startsWith(run));
  // Such as one from a call that should have been refused.
  for (const { id } of left) {
    await access.deleteApplication({ account_id, app_id: id }).catch(() => {});
    await access.deletePolicy({ account_id, policy_id: id }).catch(() => {});
  }
  expect(failures).toEqual([]);
  expect(left.map((r) => r.name)).toEqual([]);
}

/**
 * Sends a DELETE of a CA, or of an application that has one, until it
 * succeeds. It can fail with code 12055 or 10001, and later succeed.
 */
export const deleteWithCa = <T>(
  send: () => Promise<T>,
  ms = 240_000,
): Promise<T> =>
  until(async () => {
    const r = await settle(send());
    if (r.ok) return { answer: r.body };
    if (!["12055", "10001"].includes(r.error.code!)) throw r.error;
  }, ms).then((r) => r.answer);

const applications = new Set<string>();
/** Deletes the applications that the tests made so far. */
export async function deleteApplications() {
  const failures: unknown[] = [];
  // The applications share the time, so that some is left for other cleanups.
  const deadline = Date.now() + 240_000;
  for (const app_id of applications) {
    await gone(
      deleteWithCa(
        () => access.deleteApplication({ account_id, app_id }),
        deadline - Date.now(),
      ),
    ).catch((error: unknown) => failures.push(error));
  }
  applications.clear();
  expect(failures).toEqual([]);
}

/** Creates a self-hosted application, or another one with `input`. */
export async function makeApplication(
  label: string,
  input: ApplicationInput = {},
) {
  const application = await access.createApplication({
    account_id,
    name: unique(label),
    type: "self_hosted",
    ...(input.type && input.type !== "self_hosted"
      ? {}
      : input.domain || input.destinations || input.self_hosted_domains
        ? {}
        : { domain: hostname(label) }),
    ...input,
  });
  track.application(application.id);
  return application;
}

export async function makePolicy(label: string, input: PolicyInput = {}) {
  const policy = await access.createPolicy({
    account_id,
    name: unique(label),
    decision: "allow",
    include: everyone,
    ...input,
  });
  track.policy(policy.id);
  return policy;
}

/** The calls on applications through the account, and through the zone. */
export const routesOf = (access: Access) => ({
  account: {
    scope: { account_id },
    create: access.createApplication,
    get: access.getApplication,
    list: access.listApplications,
    update: access.updateApplication,
    remove: access.deleteApplication,
    putSettings: access.replaceApplicationSettings,
    patchSettings: access.updateApplicationSettings,
    revoke: access.revokeApplicationTokens,
    check: access.checkApplicationPolicies,
    createPolicy: access.createApplicationPolicy,
    getPolicy: access.getApplicationPolicy,
    listPolicies: access.listApplicationPolicies,
    updatePolicy: access.updateApplicationPolicy,
    removePolicy: access.deleteApplicationPolicy,
    createCa: access.createApplicationCa,
    getCa: access.getApplicationCa,
    removeCa: access.deleteApplicationCa,
    listCas: access.listApplicationCas,
  },
  zone: {
    scope: { zone_id },
    create: access.createZoneApplication,
    get: access.getZoneApplication,
    list: access.listZoneApplications,
    update: access.updateZoneApplication,
    remove: access.deleteZoneApplication,
    putSettings: access.replaceZoneApplicationSettings,
    patchSettings: access.updateZoneApplicationSettings,
    revoke: access.revokeZoneApplicationTokens,
    check: access.checkZoneApplicationPolicies,
    createPolicy: access.createZoneApplicationPolicy,
    getPolicy: access.getZoneApplicationPolicy,
    listPolicies: access.listZoneApplicationPolicies,
    updatePolicy: access.updateZoneApplicationPolicy,
    removePolicy: access.deleteZoneApplicationPolicy,
    createCa: access.createZoneApplicationCa,
    getCa: access.getZoneApplicationCa,
    removeCa: access.deleteZoneApplicationCa,
    listCas: access.listZoneApplicationCas,
  },
});
export const routes = routesOf(access);

// The calls of the two routes take the same members besides the scope. Their
// generated types differ, so a test that runs over both routes uses this one.
type AnyCall = (input: Record<string, unknown>) => Promise<any>;
export type Route = { scope: Record<string, string> } & Record<
  Exclude<keyof (typeof routes)["account"], "scope">,
  AnyCall
>;
export const bothRoutes = Object.entries(routes) as unknown as [
  string,
  Route,
][];

/** A call that the client doesn't have, or with members that it doesn't take. */
export async function raw(
  operation: string,
  path: Record<string, string> = {},
  body?: unknown,
  token?: string,
) {
  const answer = await call(
    operation,
    {
      path: { account_id, ...path },
      ...(body === undefined ? {} : { body }),
    },
    token === undefined ? {} : { token },
  );
  return answer?.result as any;
}

/** The result of a call, with the HTTP status, which the client leaves out. */
export async function withStatus<T>(send: () => Promise<T>) {
  const { fetch } = globalThis;
  let status: number | undefined;
  const recorded = async (...request: Parameters<typeof fetch>) => {
    const response = await fetch(...request);
    status = response.status;
    return response;
  };
  globalThis.fetch = recorded as typeof fetch;
  try {
    const result = await send();
    return { status, result };
  } finally {
    globalThis.fetch = fetch;
  }
}

/** The code and message of the refusal, and the messages of its chain. */
export async function refusal(promise: Promise<unknown>) {
  const error = await failure(promise);
  const [first] = (
    error.body as {
      errors: {
        code: number;
        message: string;
        error_chain?: { message: string }[];
      }[];
    }
  ).errors;
  return {
    status: error.status,
    code: first!.code,
    message: first!.message.replace("access.api.error.", ""),
    chain: (first!.error_chain ?? []).map((entry) => entry.message),
  };
}

export const invalid = (message: string, chain: string[] = []) => ({
  status: 400,
  code: 12130,
  message: `invalid_request: ${message}`,
  chain,
});

/** Calls `check` every second until it returns a value, for up to `ms`. */
export async function until<T>(
  check: () => Promise<T>,
  ms = 90_000,
): Promise<Exclude<T, undefined | null | false | 0 | "">> {
  const start = Date.now();
  for (;;) {
    const value = await check();
    if (value) return value as never;
    if (Date.now() - start > ms) {
      throw new Error(`the condition did not hold within ${ms} ms`);
    }
    await sleep(1000);
  }
}

/** The ID of an identity provider of the account. */
export async function anyIdentityProvider(): Promise<string> {
  const providers: { id: string }[] = await raw(
    "GET /accounts/{account_id}/access/identity_providers",
  );
  return providers[0]!.id;
}

/** Creates a tag for applications and returns its name. */
export async function makeTag(): Promise<string> {
  const name = unique("tag");
  await raw("POST /accounts/{account_id}/access/tags", {}, { name });
  onCleanup(() =>
    gone(raw("DELETE /accounts/{account_id}/access/tags/{name}", { name })),
  );
  return name;
}

/** Creates an account token with one permission group, for one hour. */
export async function makeToken(
  group: string,
  resource = `com.cloudflare.api.account.${accountId}`,
): Promise<string> {
  const { id, value } = await raw(
    "POST /accounts/{account_id}/tokens",
    {},
    {
      name: unique("token"),
      expires_on: new Date(Date.now() + 3600_000)
        .toISOString()
        .replace(/\.\d+Z$/, "Z"),
      policies: [
        {
          effect: "allow",
          permission_groups: [{ id: group }],
          resources: { [resource]: "*" },
        },
      ],
    },
  );
  onCleanup(() =>
    raw("DELETE /accounts/{account_id}/tokens/{token_id}", { token_id: id }),
  );
  return value;
}

/** Creates an Access service token and the headers that send it. */
export async function makeServiceToken() {
  const token = await raw(
    "POST /accounts/{account_id}/access/service_tokens",
    {},
    { name: unique("service") },
  );
  onCleanup(() =>
    gone(
      raw("DELETE /accounts/{account_id}/access/service_tokens/{id}", {
        id: token.id,
      }),
    ),
  );
  return {
    id: token.id as string,
    headers: {
      "CF-Access-Client-Id": token.client_id as string,
      "CF-Access-Client-Secret": token.client_secret as string,
    },
  };
}

// The system's resolver can keep the answer from before a hostname existed.
const resolver = new Resolver();
resolver.setServers(["1.1.1.1", "1.0.0.1"]);

export type Visit = {
  status: number;
  location: string;
  cookies: string[];
  // The claims of the JWT that the origin got. Undefined when the request
  // didn't reach the origin, and null when it did without a JWT.
  jwt: Record<string, any> | null | undefined;
};

/**
 * Requests `path` of a hostname whose origin is `makeOrigin`. A request that
 * gets no HTTP answer is sent again, for up to a minute.
 */
export const visit = (
  host: string,
  path = "/",
  headers: Record<string, string> = {},
  method = "GET",
): Promise<Visit> => until(() => request(host, path, headers, method), 60_000);

async function request(
  host: string,
  path: string,
  headers: Record<string, string>,
  method: string,
): Promise<Visit | undefined> {
  const addresses = await resolver.resolve4(host).catch(() => []);
  if (!addresses.length) return undefined;
  return new Promise((resolve) => {
    const sent = https.request(
      {
        host: addresses[0],
        servername: host,
        path,
        method,
        headers: { host, "user-agent": "Mozilla/5.0", ...headers },
      },
      (response) => {
        let text = "";
        response.on("data", (chunk) => (text += chunk));
        response.on("end", () => {
          const origin = /^origin (\S+)$/.exec(text)?.[1];
          resolve({
            status: response.statusCode!,
            location: response.headers.location ?? "",
            cookies: response.headers["set-cookie"] ?? [],
            jwt:
              origin === undefined
                ? undefined
                : origin === "none"
                  ? null
                  : JSON.parse(
                      Buffer.from(
                        origin.split(".")[1]!,
                        "base64url",
                      ).toString(),
                    ),
          });
        });
      },
    );
    sent.on("error", () => resolve(undefined));
    sent.end();
  });
}

async function deployWorker(name: string) {
  const form = new FormData();
  const metadata = {
    main_module: "main.js",
    compatibility_date: "2026-01-01",
  };
  form.append(
    "metadata",
    new Blob([JSON.stringify(metadata)], { type: "application/json" }),
  );
  form.append(
    "main.js",
    new File(
      [
        `export default { fetch: (request) => new Response("origin " +
          (request.headers.get("cf-access-jwt-assertion") ?? "none")) }`,
      ],
      "main.js",
      { type: "application/javascript+module" },
    ),
  );
  onCleanup(() =>
    gone(raw("DELETE /accounts/{account_id}/workers/scripts/{name}", { name })),
  );
  await call(
    "PUT /accounts/{account_id}/workers/scripts/{name}",
    { path: { account_id, name }, raw: form },
    {},
  );
}

/** Deploys a Worker without a hostname and returns its tag. */
export async function makeWorker(): Promise<string> {
  const name = unique("worker");
  await deployWorker(name);
  const scripts: { id: string; tag: string }[] = await raw(
    "GET /accounts/{account_id}/workers/scripts",
  );
  return scripts.find((script) => script.id === name)!.tag;
}

/** Deploys a Worker that answers with the JWT that it got, on a hostname. */
export async function makeOrigin() {
  const name = unique("origin");
  const host = `${name}.${zoneName}`;
  await deployWorker(name);
  const domain = await raw(
    "PUT /accounts/{account_id}/workers/domains",
    {},
    {
      hostname: host,
      service: name,
      zone_id: zoneId,
      environment: "production",
    },
  );
  onCleanup(() =>
    gone(
      raw("DELETE /accounts/{account_id}/workers/domains/{id}", {
        id: domain.id,
      }),
    ),
  );
  await until(
    async () => (await request(host, "/", {}, "GET"))?.jwt === null,
    180_000,
  );
  return { name, host };
}
