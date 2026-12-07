import type {
  BlueprintError,
  CallErrorProperties,
  HttpCallMetadata,
} from "@notation/blueprints-core";

const BASE_URL = "https://api.cloudflare.com/client/v4";

const MAX_TRIES = 5;

const TIMEOUT_MS = 120_000;

// Waits `ms`, or rejects with the signal's reason when the signal aborts first.
function sleep(ms: number, signal: AbortSignal | undefined) {
  return new Promise<void>((resolve, reject) => {
    signal?.throwIfAborted();
    const abort = () => {
      clearTimeout(timer);
      reject(signal!.reason);
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", abort);
      resolve();
    }, ms);
    signal?.addEventListener("abort", abort, { once: true });
  });
}

type Scalar = string | number | boolean;

/** The values of a request, by the place that the call's `sends` gives them. */
export interface CallRequest {
  path?: Record<string, Scalar | undefined>;
  query?: Record<string, Scalar | readonly Scalar[] | undefined>;
  header?: Record<string, Scalar | undefined>;
  /** Sent as JSON. */
  body?: unknown;
  /**
   * Sent as it is, in place of `body`. The `Content-Type` comes from `header`,
   * or from fetch for a `FormData` or `Blob`. It can't be a stream, because a
   * stream can be sent only once, and the call sends the request again after
   * a 429.
   */
  raw?: Exclude<BodyInit, ReadableStream>;
}

export interface CallOptions {
  /**
   * The API token. `CLOUDFLARE_API_TOKEN` from the environment by default. An
   * empty token sends no Authorization header.
   */
  token?: string;
  baseUrl?: string;
  /**
   * Stops the call: the request, and the wait after a 429. The call then
   * throws the signal's reason, as fetch does.
   */
  signal?: AbortSignal;
  /**
   * How long one request may take, from sending it to reading the whole
   * answer, in milliseconds. 120000 by default. A wait after a 429 isn't
   * counted. A request that takes longer throws a
   * {@link CloudflareTimeoutError}.
   */
  timeoutMs?: number;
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

// The message of an answer that isn't JSON. An HTML page, such as an error
// page from Cloudflare's edge, or a long text gives the status instead.
function textMessage(status: number, text: string) {
  const trimmed = text.trim();
  const short =
    trimmed !== "" && trimmed.length <= MAX_MESSAGE && !trimmed.startsWith("<");
  return short ? trimmed : `HTTP ${status}`;
}

// The first entry of the answer's `errors`. The answer can be any JSON, so
// each part of it is checked.
function firstError(body: unknown) {
  if (typeof body !== "object" || body === null) return undefined;
  const errors = (body as { errors?: unknown }).errors;
  if (!Array.isArray(errors)) return undefined;
  const first: unknown = errors[0];
  if (typeof first !== "object" || first === null) return undefined;
  const { code, message } = first as Record<string, unknown>;
  return typeof message === "string" ? { code, message } : undefined;
}

// The method of a call's name, such as `GET` in `GET /accounts/{account_id}`.
const methodOf = (call: string) => call.slice(0, call.indexOf(" "));

/**
 * The answer to a call that failed. `call` is the call's name as a blueprint
 * writes it, and `path` is the path that the request was sent to, with the
 * values in place of the names and without the query. `body` is the answer as
 * Cloudflare sent it: the parsed JSON, which is usually an {@link Envelope},
 * or the whole text when the answer isn't JSON. `code` and `message` come from
 * the first entry of the envelope's `errors`. When the answer isn't JSON,
 * `message` is the text when it is at most 200 characters and isn't HTML, and
 * else `HTTP` and the status. Any other answer gives `HTTP` and the status.
 *
 * When a client's method throws the error, `matched` and `metadata` are the
 * call's blueprint error that it matched and the details of the call, which
 * `matchError` and `errorMetadata` read. Each call throws its own error.
 */
export class CloudflareError
  extends Error
  implements CallErrorProperties<HttpCallMetadata>
{
  override name = "CloudflareError";
  readonly code: string | undefined;
  declare readonly matched?: BlueprintError;
  declare readonly metadata?: HttpCallMetadata;

  constructor(
    readonly call: string,
    readonly path: string,
    readonly status: number,
    readonly body: unknown,
  ) {
    const first = firstError(body);
    const message =
      first?.message ??
      (typeof body === "string" ? textMessage(status, body) : `HTTP ${status}`);
    super(message);
    this.code =
      first === undefined || first.code == null
        ? undefined
        : String(first.code);
  }
}

/**
 * A request that failed before Cloudflare's answer arrived, such as when the
 * connection failed or was cut. The request may or may not have reached
 * Cloudflare, so a call that changes something may have changed it. `call`
 * and `path` are as in {@link CloudflareError}. `cause` is the error that
 * fetch threw.
 *
 * A client's method also throws it for an error from before the request was
 * sent, such as when the token function throws, with the call's path
 * template as `path` and the error as `cause`. Such a request didn't reach
 * Cloudflare. `matched` and `metadata` are as in {@link CloudflareError}.
 */
export class CloudflareNetworkError
  extends Error
  implements CallErrorProperties<HttpCallMetadata>
{
  override name = "CloudflareNetworkError";
  declare readonly matched?: BlueprintError;
  declare readonly metadata?: HttpCallMetadata;

  constructor(
    readonly call: string,
    readonly path: string,
    message: string,
    options?: { cause?: unknown },
  ) {
    super(message, options);
  }
}

/**
 * A request that took longer than the call's `timeoutMs`. As with any
 * {@link CloudflareNetworkError}, the request may or may not have reached
 * Cloudflare.
 */
export class CloudflareTimeoutError extends CloudflareNetworkError {
  override name = "CloudflareTimeoutError";

  constructor(
    call: string,
    path: string,
    readonly timeoutMs: number,
    options?: { cause?: unknown },
  ) {
    const request = `${methodOf(call)} ${path}`;
    super(
      call,
      path,
      `${request} had no answer after ${timeoutMs} ms`,
      options,
    );
  }
}

function env(name: string): string | undefined {
  return (globalThis as any).process?.env?.[name];
}

function url(name: string, request: CallRequest, baseUrl: string) {
  const match = /^([A-Z]+) (\/\S*)$/.exec(name);
  if (!match) throw new Error(`Not a REST call: ${name}`);
  const path = match[2]!.replace(/\{([^}]+)\}/g, (_, param: string) => {
    const value = request.path?.[param];
    if (value === undefined) throw new Error(`${name} needs ${param}`);
    const text = String(value);
    // An empty segment makes another path, such as the list call in place of
    // a get. The URL resolves `.` and `..` away.
    if (text === "" || text === "." || text === "..") {
      throw new Error(
        `${name} can't send ${JSON.stringify(text)} as ${param}. A path value can't be empty, "." or "..".`,
      );
    }
    return encodeURIComponent(text);
  });
  const query = new URLSearchParams();
  for (const [name, value] of Object.entries(request.query ?? {})) {
    if (value === undefined) continue;
    for (const item of Array.isArray(value) ? value : [value]) {
      query.append(name, String(item));
    }
  }
  const search = query.size > 0 ? `?${query}` : "";
  return { method: match[1]!, path, href: `${baseUrl}${path}${search}` };
}

// The caller's headers replace the defaults. Header names ignore case, so a
// caller's `content-type` replaces the default `Content-Type`.
function headers(request: CallRequest, token: string | undefined) {
  const result = new Headers();
  if (token) result.set("Authorization", `Bearer ${token}`);
  if (request.raw === undefined && request.body !== undefined) {
    result.set("Content-Type", "application/json");
  }
  for (const [name, value] of Object.entries(request.header ?? {})) {
    if (value !== undefined) result.set(name, String(value));
  }
  return result;
}

function retryAfter(header: string | null) {
  const seconds =
    header === null || header.trim() === "" ? NaN : Number(header);
  return Number.isFinite(seconds) && seconds >= 0 ? seconds : 5;
}

// A token from the options is used as it is, so an empty one sends no
// Authorization header. Only an empty or unset environment variable is a
// missing token.
function token(options: CallOptions) {
  if (options.token !== undefined) return options.token;
  const token = env("CLOUDFLARE_API_TOKEN");
  if (!token) throw new Error("No Cloudflare API token");
  return token;
}

// Sends one request and reads the whole answer. A failure before the whole
// answer has arrived throws a CloudflareNetworkError, or a
// CloudflareTimeoutError after `timeoutMs`. When the caller's signal aborts,
// it throws the signal's reason.
async function send(
  name: string,
  path: string,
  href: string,
  init: RequestInit,
  options: CallOptions,
) {
  const timeoutMs = options.timeoutMs ?? TIMEOUT_MS;
  const timeout = AbortSignal.timeout(timeoutMs);
  const signal = options.signal
    ? AbortSignal.any([options.signal, timeout])
    : timeout;
  try {
    const response = await fetch(href, { ...init, signal });
    return { response, text: await response.text() };
  } catch (error) {
    if (options.signal?.aborted) throw options.signal.reason;
    if (timeout.aborted) {
      throw new CloudflareTimeoutError(name, path, timeoutMs, { cause: error });
    }
    const reason = error instanceof Error ? error.message : String(error);
    throw new CloudflareNetworkError(
      name,
      path,
      `${methodOf(name)} ${path} failed before Cloudflare answered: ${reason}`,
      { cause: error },
    );
  }
}

/**
 * Makes a call to Cloudflare's API. `name` is the call's name as a blueprint
 * writes it, such as `GET /accounts/{account_id}/r2/buckets`. Returns the JSON
 * answer, the text when the answer isn't JSON, or undefined when the answer is
 * empty.
 *
 * Throws a {@link CloudflareError} when the status isn't 2xx or the answer's
 * `success` is false. Throws a {@link CloudflareNetworkError} when a request
 * fails before the answer arrives, and a {@link CloudflareTimeoutError} when a
 * request takes longer than `timeoutMs`. In both cases the request may have
 * reached Cloudflare. When `signal` aborts, it throws the signal's reason.
 *
 * After a 429 it waits for `retry-after`, or 5 seconds when that isn't a
 * number of seconds, and calls again. It waits 60 seconds at most, and throws
 * the 429 after 5 tries.
 */
export async function call<Output = Envelope>(
  name: string,
  request: CallRequest = {},
  options: CallOptions = {},
): Promise<Output> {
  options.signal?.throwIfAborted();
  const { method, path, href } = url(
    name,
    request,
    options.baseUrl ?? BASE_URL,
  );
  const init: RequestInit = {
    method,
    headers: headers(request, token(options)),
    body:
      request.raw ??
      (request.body === undefined ? undefined : JSON.stringify(request.body)),
  };
  for (let tries = 1; ; tries++) {
    const { response, text } = await send(name, path, href, init, options);
    if (response.status === 429 && tries < MAX_TRIES) {
      const seconds = retryAfter(response.headers.get("retry-after"));
      await sleep(Math.min(seconds, 60) * 1000, options.signal);
      continue;
    }
    let body: unknown;
    try {
      body = JSON.parse(text);
    } catch {
      body = text;
    }
    const refused =
      typeof body === "object" &&
      body !== null &&
      (body as { success?: unknown }).success === false;
    if (!response.ok || refused) {
      throw new CloudflareError(name, path, response.status, body);
    }
    return (text === "" ? undefined : body) as Output;
  }
}
