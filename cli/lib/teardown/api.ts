import { setTimeout as sleep } from "node:timers/promises";

/** Thrown while the provider is still preparing a resource for its removal. */
export class Waiting extends Error {
  override name = "Waiting";
}

class CloudflareRefusal extends Error {
  readonly status: number;
  readonly code: string | undefined;
  constructor(call: string, status: number, errors: any) {
    const [first] = Array.isArray(errors) ? errors : [];
    super(`${call} answered ${status} ${first?.message ?? ""}`.trim());
    this.status = status;
    this.code = first?.code === undefined ? undefined : String(first.code);
  }
}

type CloudflareRequest = {
  path?: Record<string, string | undefined>;
  query?: Record<string, unknown>;
  header?: Record<string, string | undefined>;
  body?: unknown;
};

/** Calls the providers with the credentials of the environment. */
export type Api = {
  aws(service: string, command: string, input: object): Promise<any>;
  /** `call` is a method and a template, such as `DELETE /user/tokens/{id}`. */
  cloudflare(call: string, request?: CloudflareRequest): Promise<any>;
};

export function errorCode(error: unknown) {
  const { code, name } = error as { code?: unknown; name?: string };
  return typeof code === "string" ? code : name;
}

// Cloudflare answers 404 with these when a path is wrong, such as for an
// account that doesn't exist, which says nothing about the resource.
const NO_ROUTE = new Set(["7000", "7003"]);

function statusOf(error: unknown) {
  const { status, $metadata } = error as {
    status?: number;
    $metadata?: { httpStatusCode?: number };
  };
  return status ?? $metadata?.httpStatusCode;
}

/** Whether the credentials don't allow the call, so it can't be retried. */
export const isDenied = (error: unknown) =>
  [401, 403].includes(statusOf(error) ?? 0);

/** Whether an error says that the resource doesn't exist. */
export function isMissing(error: unknown, codes: string[] = []) {
  const code = errorCode(error) ?? "";
  if (NO_ROUTE.has(code)) return false;
  return (
    statusOf(error) === 404 ||
    codes.includes(code) ||
    /NotFound|NoSuch|NonExist|NotExist/.test(code)
  );
}

// Some APIs refuse the token that the other tests use.
function tokenFor(template: string) {
  const { env } = process;
  return (
    (template.startsWith("/user/tokens")
      ? env.CLOUDFLARE_USER_TOKENS_API_TOKEN
      : template.includes("/builds/")
        ? env.CLOUDFLARE_USER_API_TOKEN
        : undefined) || env.CLOUDFLARE_API_TOKEN
  );
}

async function cloudflare(call: string, request: CloudflareRequest = {}) {
  const [method, template] = call.split(" ") as [string, string];
  const path = template.replace(/\{(\w+)\}/g, (_, name: string) => {
    const value = request.path?.[name];
    if (!value) throw new Error(`${call} needs ${name}, which wasn't recorded`);
    return encodeURIComponent(value);
  });
  const url = new URL("https://api.cloudflare.com/client/v4" + path);
  for (const [name, value] of Object.entries(request.query ?? {}))
    if (value !== undefined) url.searchParams.set(name, String(value));
  const headers = new Headers({
    authorization: `Bearer ${tokenFor(template)}`,
  });
  for (const [name, value] of Object.entries(request.header ?? {}))
    if (value !== undefined) headers.set(name, value);
  if (request.body !== undefined)
    headers.set("content-type", "application/json");
  for (let attempt = 0; ; attempt++) {
    const response = await fetch(url, {
      method,
      headers,
      body:
        request.body === undefined ? undefined : JSON.stringify(request.body),
      signal: AbortSignal.timeout(60_000),
    });
    const answer: any = await response.json().catch(() => undefined);
    if (response.ok && answer?.success !== false) return answer;
    if (response.status !== 429 || attempt === 5)
      throw new CloudflareRefusal(call, response.status, answer?.errors);
    await sleep(5000 * (attempt + 1));
  }
}

/** Calls the providers, and AWS in one region. */
export function providerApi(region = process.env.AWS_REGION): Api {
  const clients = new Map<string, Promise<any>>();
  const open = async (service: string) => {
    const sdk = await import(`@aws-sdk/client-${service}`);
    const Client = Object.entries(sdk).find(
      ([name, value]) =>
        name.endsWith("Client") && name !== "__Client" && value,
    )![1] as new (options: object) => any;
    return { sdk, client: new Client({ region, maxAttempts: 8 }) };
  };
  return {
    cloudflare,
    async aws(service, command, input) {
      if (!clients.has(service)) clients.set(service, open(service));
      const { sdk, client } = await clients.get(service)!;
      return client.send(new sdk[command + "Command"](input));
    },
  };
}
