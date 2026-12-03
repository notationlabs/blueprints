const BASE_URL = "https://api.cloudflare.com/client/v4";

const MAX_TRIES = 5;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

type Scalar = string | number | boolean;

/** The values of a request, by the place that the call's `sends` gives them. */
export interface Request {
  path?: Record<string, Scalar | undefined>;
  query?: Record<string, Scalar | readonly Scalar[] | undefined>;
  header?: Record<string, Scalar | undefined>;
  /** Sent as JSON. */
  body?: unknown;
  /**
   * Sent as it is, in place of `body`. The `Content-Type` comes from `header`,
   * or from fetch for a `FormData` or `Blob`.
   */
  raw?: BodyInit;
}

export interface CallOptions {
  /** The API token. `CLOUDFLARE_API_TOKEN` from the environment by default. */
  token?: string;
  baseUrl?: string;
}

/** An entry of the `errors` or `messages` list of Cloudflare's answer. */
export interface Message {
  code: number;
  message: string;
}

/** The JSON envelope of Cloudflare's answer. */
export interface Envelope {
  success: boolean;
  errors: Message[];
  messages: Message[];
  result: unknown;
  result_info?: unknown;
}

const MAX_MESSAGE = 200;

// The message of an answer that isn't JSON. For an HTML page, such as a 502
// from Cloudflare's edge, it is the status and the page's title, or the page's
// text when it has no title. Other text is kept as it is when it is short.
function textMessage(status: number, text: string) {
  const html = /^\s*</.test(text);
  const title = html
    ? /<title[^>]*>([\s\S]*?)<\/title>/i.exec(text)?.[1]
    : undefined;
  const plain = (title ?? (html ? text.replace(/<[^>]*>/g, " ") : text))
    .replace(/\s+/g, " ")
    .trim();
  if (plain === "") return `HTTP ${status}`;
  const short =
    plain.length > MAX_MESSAGE
      ? `${plain.slice(0, MAX_MESSAGE).trimEnd()}…`
      : plain;
  return html ? `HTTP ${status}: ${short}` : short;
}

/**
 * The answer to a call that failed. `body` is the answer as Cloudflare sent
 * it: the JSON envelope, or the whole text when the answer isn't JSON. `code`
 * and `message` come from the first entry of the envelope's `errors`. When the
 * answer isn't JSON, `message` is short: the title of an HTML page, or the
 * first 200 characters of the text.
 */
export class CloudflareError extends Error {
  override name = "CloudflareError";
  readonly code: string | undefined;

  constructor(
    readonly call: string,
    readonly status: number,
    readonly body: Envelope | string,
  ) {
    const errors =
      typeof body === "object" && body !== null ? (body.errors ?? []) : [];
    const message =
      errors[0]?.message ??
      (typeof body === "string" ? textMessage(status, body) : `HTTP ${status}`);
    super(message);
    this.code = errors[0] === undefined ? undefined : String(errors[0].code);
  }
}

function env(name: string): string | undefined {
  return (globalThis as any).process?.env?.[name];
}

function url(name: string, request: Request, baseUrl: string) {
  const match = /^([A-Z]+) (\/\S*)$/.exec(name);
  if (!match) throw new Error(`Not a REST call: ${name}`);
  const path = match[2]!.replace(/\{([^}]+)\}/g, (_, param: string) => {
    const value = request.path?.[param];
    if (value === undefined) throw new Error(`${name} needs ${param}`);
    return encodeURIComponent(String(value));
  });
  const query = new URLSearchParams();
  for (const [name, value] of Object.entries(request.query ?? {})) {
    if (value === undefined) continue;
    for (const item of Array.isArray(value) ? value : [value]) {
      query.append(name, String(item));
    }
  }
  const search = query.size > 0 ? `?${query}` : "";
  return { method: match[1]!, href: `${baseUrl}${path}${search}` };
}

function headers(request: Request, token: string | undefined) {
  const result: Record<string, string> = {};
  if (token) result.Authorization = `Bearer ${token}`;
  if (request.raw === undefined && request.body !== undefined) {
    result["Content-Type"] = "application/json";
  }
  for (const [name, value] of Object.entries(request.header ?? {})) {
    if (value !== undefined) result[name] = String(value);
  }
  return result;
}

function retryAfter(header: string | null) {
  const seconds =
    header === null || header.trim() === "" ? NaN : Number(header);
  return Number.isFinite(seconds) && seconds >= 0 ? seconds : 5;
}

function token(options: CallOptions) {
  if (options.token !== undefined) return options.token;
  const token = env("CLOUDFLARE_API_TOKEN");
  if (!token) throw new Error("No Cloudflare API token");
  return token;
}

/**
 * Makes a call to Cloudflare's API. `name` is the call's name as a blueprint
 * writes it, such as `GET /accounts/{account_id}/r2/buckets`. Returns the JSON
 * answer, the text when the answer isn't JSON, or undefined when the answer is
 * empty. Throws a {@link CloudflareError} when the status isn't 2xx or the
 * answer's `success` is false. After a 429 it waits for `retry-after`, or 5
 * seconds when that isn't a number of seconds, and calls again. It waits 60
 * seconds at most, and throws the 429 after 5 tries.
 */
export async function call<Response = Envelope>(
  name: string,
  request: Request = {},
  options: CallOptions = {},
): Promise<Response> {
  const { method, href } = url(name, request, options.baseUrl ?? BASE_URL);
  const init = {
    method,
    headers: headers(request, token(options)),
    body:
      request.raw ??
      (request.body === undefined ? undefined : JSON.stringify(request.body)),
  };
  for (let tries = 1; ; tries++) {
    const response = await fetch(href, init);
    if (response.status === 429 && tries < MAX_TRIES) {
      const seconds = retryAfter(response.headers.get("retry-after"));
      await response.body?.cancel();
      await sleep(Math.min(seconds, 60) * 1000);
      continue;
    }
    const text = await response.text();
    let body: Envelope | string;
    try {
      body = JSON.parse(text);
    } catch {
      body = text;
    }
    const refused =
      typeof body === "object" && body !== null && body.success === false;
    if (!response.ok || refused) {
      throw new CloudflareError(name, response.status, body);
    }
    return (text === "" ? undefined : body) as Response;
  }
}
