import {
  type ErrorEntry,
  type ErrorKind,
  type HttpCallMetadata,
} from "@notation/blueprints-core";
import {
  brandError,
  findErrorEntry,
  markError,
} from "@notation/blueprints-core/internal";

const BASE_URL = "https://api.cloudflare.com/client/v4";

const MAX_TRIES = 5;

const REQUEST_TIMEOUT = 120_000;

// Waits `ms`, or rejects with `cancelled()` when the signal aborts first.
function sleep(
  ms: number,
  signal: AbortSignal | undefined,
  cancelled: () => Error,
) {
  return new Promise<void>((resolve, reject) => {
    if (signal?.aborted) return reject(cancelled());
    const abort = () => {
      clearTimeout(timer);
      reject(cancelled());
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
  /**
   * The query's parameters. A list repeats its parameter for each entry, such
   * as `scopes=a&scopes=b`, unless `commaSeparated` names it. An empty list
   * sends no parameter.
   */
  query?: Record<string, Scalar | readonly Scalar[] | undefined>;
  /**
   * The lists of `query` that are sent as one parameter whose value is the
   * entries separated by commas, such as `scopes=a,b`. An entry of such a
   * list can't have a comma.
   */
  commaSeparated?: readonly string[];
  header?: Record<string, Scalar | undefined>;
  /**
   * The parts of a multipart body, sent in place of `body`. A `Uint8Array` or
   * `Blob` is sent as a file, a `File` with its name and type. A string is
   * sent as it is, a number or boolean as text, and any other value as JSON.
   * A part whose value is undefined isn't sent.
   */
  part?: Record<string, unknown>;
  /** Sent as JSON. A `Uint8Array` in it is sent as a base64 string. */
  body?: unknown;
  /**
   * Sent as it is, in place of `body`. The `Content-Type` comes from `header`,
   * or from fetch for a `FormData` or `Blob`, and is
   * `application/octet-stream` for bytes. It can't be a stream, because a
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
   * throws a {@link CloudflareCancelledError}, with the signal's reason as its
   * `cause`.
   */
  abortSignal?: AbortSignal;
  /**
   * How long one request may take, from sending it to reading the whole
   * answer, in milliseconds. 120000 by default. A wait after a 429 isn't
   * counted. A request that takes longer throws a
   * {@link CloudflareTimeoutError}.
   */
  requestTimeout?: number;
  /**
   * The call's blueprint errors. A failed call throws the class of the kind of
   * the entry that Cloudflare's answer matches, such as
   * {@link CloudflareNotFoundError}, with the entry as `matched`.
   */
  errors?: readonly ErrorEntry[];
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

// The code and message of an answer that failed. The answer can be any JSON,
// so each part of the first entry of its `errors` is checked.
function answerOf(status: number, body: unknown) {
  const errors =
    typeof body === "object" && body !== null
      ? (body as { errors?: unknown }).errors
      : undefined;
  const first: unknown = Array.isArray(errors) ? errors[0] : undefined;
  const { code, message } =
    typeof first === "object" && first !== null
      ? (first as Record<string, unknown>)
      : {};
  if (typeof message === "string") {
    return { code: code == null ? undefined : String(code), message };
  }
  return {
    code: undefined,
    message:
      typeof body === "string" ? textMessage(status, body) : `HTTP ${status}`,
  };
}

// The method of a call's name, such as `GET` in `GET /accounts/{account_id}`.
const methodOf = (call: string) => call.slice(0, call.indexOf(" "));

interface CloudflareErrorDetails {
  call: string;
  path: string;
  message: string;
  status?: number;
  code?: string;
  body?: unknown;
  matched?: ErrorEntry;
}

/**
 * A call to Cloudflare's API that failed. Its subclasses say why: the kind of
 * the call's blueprint error that the answer matched, such as
 * {@link CloudflareNotFoundError}, or {@link CloudflareNetworkError} when no
 * answer arrived. A `CloudflareError` itself is an answer that matched no
 * entry, or an entry of kind `unknown`.
 *
 * `call` is the call's name as a blueprint writes it, and `path` is the path
 * that the request was sent to, with the values in place of the names and
 * without the query, or the call's path template when the call failed before
 * the request was sent. `status`, `code` and `body` are absent when no answer
 * arrived. `body` is the answer as Cloudflare sent it: the parsed JSON, which
 * is usually an {@link Envelope}, or the whole text when the answer isn't
 * JSON. `code` and `message` come from the first entry of the envelope's
 * `errors`. When the answer isn't JSON, `message` is the text when it is at
 * most 200 characters and isn't HTML, and else `HTTP` and the status. Any
 * other answer gives `HTTP` and the status.
 *
 * `matched` is the call's blueprint error that the answer matched, and
 * `metadata` the details of the call, which `matchError` and `errorMetadata`
 * read. Each call throws its own error.
 */
export class CloudflareError extends Error {
  override name = "CloudflareError";
  readonly call: string;
  readonly path: string;
  readonly status: number | undefined;
  readonly code: string | undefined;
  readonly body: unknown;
  readonly matched: ErrorEntry | undefined;
  readonly metadata: HttpCallMetadata;

  constructor(details: CloudflareErrorDetails, options?: ErrorOptions) {
    const { call, path, message, status, code, body, matched } = details;
    super(message, options);
    this.call = call;
    this.path = path;
    this.status = status;
    this.code = code;
    this.body = body;
    this.matched = matched;
    this.metadata = {
      provider: "Cloudflare",
      call,
      method: methodOf(call),
      path,
      ...(status !== undefined && {
        status,
        ...(code !== undefined && { code }),
      }),
    };
    markError(this);
    // The same identifier as the client's method, which client.ts gives it.
    // A call's name tells it apart from every other Cloudflare call.
    brandError(this, `cloudflare ${call}`);
  }
}

/** An answer that matched a blueprint error of kind `not found`. */
export class CloudflareNotFoundError extends CloudflareError {
  override name = "CloudflareNotFoundError";
}

/** An answer that matched a blueprint error of kind `already exists`. */
export class CloudflareAlreadyExistsError extends CloudflareError {
  override name = "CloudflareAlreadyExistsError";
}

/**
 * An answer that matched a blueprint error of kind `refused`: the resource
 * isn't in a state that allows the call.
 */
export class CloudflarePreconditionError extends CloudflareError {
  override name = "CloudflarePreconditionError";
}

/**
 * An answer that matched a blueprint error of kind `retry`: the same call can
 * succeed later.
 */
export class CloudflareUnavailableError extends CloudflareError {
  override name = "CloudflareUnavailableError";
}

/** An answer that matched a blueprint error of kind `quota`. */
export class CloudflareQuotaExceededError extends CloudflareError {
  override name = "CloudflareQuotaExceededError";
}

/**
 * An answer that matched a blueprint error of kind `invalid input`, or a call
 * whose path values or comma-separated query lists can't be sent, which
 * throws before the request.
 */
export class CloudflareInvalidInputError extends CloudflareError {
  override name = "CloudflareInvalidInputError";
}

/**
 * An answer that matched a blueprint error of kind `permission`, or a call
 * without a token, which throws before the request.
 */
export class CloudflarePermissionError extends CloudflareError {
  override name = "CloudflarePermissionError";
}

/**
 * A request that failed before Cloudflare's answer arrived, such as when the
 * connection failed or was cut. The request may or may not have reached
 * Cloudflare, so a call that changes something may have changed it. `cause`
 * is the error that fetch threw.
 */
export class CloudflareNetworkError extends CloudflareError {
  override name = "CloudflareNetworkError";
}

/**
 * A request that took longer than the call's `requestTimeout`. As with any
 * {@link CloudflareNetworkError}, the request may or may not have reached
 * Cloudflare.
 */
export class CloudflareTimeoutError extends CloudflareNetworkError {
  override name = "CloudflareTimeoutError";
  readonly requestTimeout: number;

  constructor(
    details: CloudflareErrorDetails & { requestTimeout: number },
    options?: ErrorOptions,
  ) {
    super(details, options);
    this.requestTimeout = details.requestTimeout;
  }
}

/**
 * A call that its `abortSignal` stopped, before or while it waited for an
 * answer. A call that changes something may have changed it. `cause` is the signal's
 * reason.
 */
export class CloudflareCancelledError extends CloudflareError {
  override name = "CloudflareCancelledError";
}

// The error of a call that `signal` stopped. `path` is the call's path
// template when the call stopped before its request was sent.
const cancelled = (name: string, path: string, signal: AbortSignal) =>
  new CloudflareCancelledError(
    { call: name, path, message: `${methodOf(name)} ${path} was cancelled` },
    { cause: signal.reason },
  );

// The class of an answer that matched an entry of each kind.
const kindClasses: Record<ErrorKind, typeof CloudflareError> = {
  "not found": CloudflareNotFoundError,
  "already exists": CloudflareAlreadyExistsError,
  refused: CloudflarePreconditionError,
  retry: CloudflareUnavailableError,
  quota: CloudflareQuotaExceededError,
  "invalid input": CloudflareInvalidInputError,
  permission: CloudflarePermissionError,
  unknown: CloudflareError,
};

function env(name: string): string | undefined {
  return (globalThis as any).process?.env?.[name];
}

function url(name: string, request: CallRequest, options: CallOptions) {
  const parts = /^([A-Z]+) (\/\S*)$/.exec(name);
  if (!parts) {
    const message = `Not a REST call: ${name}`;
    throw new CloudflareInvalidInputError({ call: name, path: name, message });
  }
  const template = parts[2]!;
  const path = template.replace(/\{([^}]+)\}/g, (_, param: string) => {
    const value = request.path?.[param];
    if (value === undefined) {
      const message = `${name} needs ${param}`;
      throw new CloudflareInvalidInputError({
        call: name,
        path: template,
        message,
      });
    }
    const text = String(value);
    // An empty segment makes another path, such as the list call in place of
    // a get. The URL resolves `.` and `..` away.
    if (text === "" || text === "." || text === "..") {
      const message = `${name} can't send ${JSON.stringify(text)} as ${param}. A path value can't be empty, "." or "..".`;
      throw new CloudflareInvalidInputError({
        call: name,
        path: template,
        message,
      });
    }
    return encodeURIComponent(text);
  });
  // Each value is percent-encoded. The commas between the entries of a
  // comma-separated list are not, because the API splits the value at them.
  // A comma inside an entry would split the entry too, so it is refused.
  const query: string[] = [];
  for (const [param, value] of Object.entries(request.query ?? {})) {
    if (value === undefined) continue;
    const key = encodeURIComponent(param);
    const items = (Array.isArray(value) ? value : [value]).map(String);
    if (!Array.isArray(value) || !request.commaSeparated?.includes(param)) {
      for (const item of items) {
        query.push(`${key}=${encodeURIComponent(item)}`);
      }
      continue;
    }
    if (items.length === 0) continue;
    if (items.some((item) => item.includes(","))) {
      const message = `${name} can't send a ${param} item with a comma, because the list is sent as one comma-separated value.`;
      throw new CloudflareInvalidInputError({
        call: name,
        path: template,
        message,
      });
    }
    query.push(`${key}=${items.map(encodeURIComponent).join(",")}`);
  }
  const search = query.length > 0 ? `?${query.join("&")}` : "";
  const href = `${options.baseUrl ?? BASE_URL}${path}${search}`;
  return { method: parts[1]!, template, path, href };
}

// The caller's headers replace the defaults. Header names ignore case, so a
// caller's `content-type` replaces the default `Content-Type`. fetch gives a
// multipart body its own, with the boundary between its parts.
function headers(request: CallRequest, token: string | undefined) {
  const result = new Headers();
  if (token) result.set("Authorization", `Bearer ${token}`);
  if (request.raw !== undefined) {
    if (ArrayBuffer.isView(request.raw) || request.raw instanceof ArrayBuffer) {
      result.set("Content-Type", "application/octet-stream");
    }
  } else if (request.part === undefined && request.body !== undefined) {
    result.set("Content-Type", "application/json");
  }
  for (const [name, value] of Object.entries(request.header ?? {})) {
    if (value !== undefined) result.set(name, String(value));
  }
  return result;
}

// The base64 text of `bytes`. `btoa` takes a string of one character per
// byte, which is built in chunks, because a spread of a large array passes
// too many arguments.
function base64(bytes: Uint8Array) {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

// A JSON body, with each Uint8Array in it as base64, as AWS's JSON protocol
// sends a blob.
const json = (body: unknown) =>
  JSON.stringify(body, (_, value) =>
    value instanceof Uint8Array ? base64(value) : value,
  );

// The multipart body of `parts`.
function formData(parts: Record<string, unknown>) {
  const form = new FormData();
  for (const [name, value] of Object.entries(parts)) {
    if (value === undefined) continue;
    if (value instanceof Blob) form.append(name, value);
    else if (value instanceof Uint8Array) {
      // A copy, whose buffer TypeScript knows is not shared, as Blob needs.
      form.append(name, new Blob([value.slice()]));
    } else if (typeof value === "string") form.append(name, value);
    else if (typeof value === "number" || typeof value === "boolean") {
      form.append(name, String(value));
    } else form.append(name, JSON.stringify(value));
  }
  return form;
}

// The body of a request. A multipart body is made for each try, so that the
// request can be sent again after a 429.
function bodyOf(request: CallRequest): BodyInit | undefined {
  if (request.raw !== undefined) return request.raw;
  if (request.part !== undefined) return formData(request.part);
  return request.body === undefined ? undefined : json(request.body);
}

function retryAfter(header: string | null) {
  const seconds =
    header === null || header.trim() === "" ? NaN : Number(header);
  return Number.isFinite(seconds) && seconds >= 0 ? seconds : 5;
}

// A token from the options is used as it is, so an empty one sends no
// Authorization header. Only an empty or unset environment variable is a
// missing token. The blueprints model Cloudflare's answer to a bad token as
// `permission`, so a missing one is a permission error too.
function token(name: string, template: string, options: CallOptions) {
  if (options.token !== undefined) return options.token;
  const token = env("CLOUDFLARE_API_TOKEN");
  if (!token) {
    const message = "No Cloudflare API token";
    throw new CloudflarePermissionError({
      call: name,
      path: template,
      message,
    });
  }
  return token;
}

// Sends one request and reads the whole answer. A failure before the whole
// answer has arrived throws a CloudflareNetworkError, or a
// CloudflareTimeoutError after `requestTimeout`. When the caller's signal
// aborts, it throws a CloudflareCancelledError.
async function send(
  name: string,
  path: string,
  href: string,
  init: RequestInit,
  options: CallOptions,
) {
  const requestTimeout = options.requestTimeout ?? REQUEST_TIMEOUT;
  const timeout = AbortSignal.timeout(requestTimeout);
  const signal = options.abortSignal
    ? AbortSignal.any([options.abortSignal, timeout])
    : timeout;
  try {
    const response = await fetch(href, { ...init, signal });
    return { response, bytes: new Uint8Array(await response.arrayBuffer()) };
  } catch (error) {
    if (options.abortSignal?.aborted) {
      throw cancelled(name, path, options.abortSignal);
    }
    const request = `${methodOf(name)} ${path}`;
    if (timeout.aborted) {
      const message = `${request} had no answer after ${requestTimeout} ms`;
      throw new CloudflareTimeoutError(
        { call: name, path, message, requestTimeout },
        { cause: error },
      );
    }
    const reason = error instanceof Error ? error.message : String(error);
    const message = `${request} failed before Cloudflare answered: ${reason}`;
    throw new CloudflareNetworkError(
      { call: name, path, message },
      { cause: error },
    );
  }
}

/** Cloudflare's answer to a call, as {@link exchange} gives it. */
export interface Exchange {
  status: number;
  headers: Headers;
  /** The whole body of the answer. */
  bytes: Uint8Array;
}

/** The options of {@link exchange}. */
export interface ExchangeOptions extends CallOptions {
  /**
   * What a successful answer's body is. `json`, by default, is Cloudflare's
   * JSON envelope, and an answer whose `success` is false fails. `bytes` is
   * any bytes, such as a stored value, which aren't read, so a value whose
   * text is `{"success":false}` doesn't fail. A failed answer is read as JSON
   * in both cases.
   */
  answer?: "json" | "bytes";
}

const decoder = new TextDecoder();

// The JSON of an answer's body, or its text when it isn't JSON.
function parse(bytes: Uint8Array): unknown {
  const text = decoder.decode(bytes);
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

/**
 * Makes a call to Cloudflare's API, as {@link call} does, and returns the
 * status, headers and bytes of the answer. It fails as `call` does, except
 * that with `answer: "bytes"` a 2xx answer always succeeds.
 */
export async function exchange(
  name: string,
  request: CallRequest = {},
  options: ExchangeOptions = {},
): Promise<Exchange> {
  const { method, template, path, href } = url(name, request, options);
  if (options.abortSignal?.aborted) {
    throw cancelled(name, template, options.abortSignal);
  }
  const head = headers(request, token(name, template, options));
  for (let tries = 1; ; tries++) {
    const init: RequestInit = { method, headers: head, body: bodyOf(request) };
    const { response, bytes } = await send(name, path, href, init, options);
    if (response.status === 429 && tries < MAX_TRIES) {
      const seconds = retryAfter(response.headers.get("retry-after"));
      await sleep(Math.min(seconds, 60) * 1000, options.abortSignal, () =>
        cancelled(name, path, options.abortSignal!),
      );
      continue;
    }
    const { status } = response;
    const answer = { status, headers: response.headers, bytes };
    if (response.ok && options.answer === "bytes") return answer;
    const body = parse(bytes);
    const refused =
      typeof body === "object" &&
      body !== null &&
      (body as { success?: unknown }).success === false;
    if (response.ok && !refused) return answer;
    const { code, message } = answerOf(status, body);
    const matched = findErrorEntry(options.errors ?? [], {
      code,
      status,
      message,
    });
    const Class = kindClasses[matched?.kind ?? "unknown"];
    throw new Class({ call: name, path, status, code, body, message, matched });
  }
}

/**
 * Makes a call to Cloudflare's API. `name` is the call's name as a blueprint
 * writes it, such as `GET /accounts/{account_id}/r2/buckets`. Returns the JSON
 * answer, the text when the answer isn't JSON, or undefined when the answer is
 * empty.
 *
 * A failed call throws a {@link CloudflareError}. When the status isn't 2xx
 * or the answer's `success` is false, the error's class is that of the kind
 * of the entry of `errors` that the answer matches, such as
 * {@link CloudflareNotFoundError}, or `CloudflareError` itself when it
 * matches none. It throws a
 * {@link CloudflareNetworkError} when a request fails before the answer
 * arrives, and a {@link CloudflareTimeoutError} when a request takes longer
 * than `requestTimeout`. In both cases the request may have reached
 * Cloudflare. Throws a {@link CloudflareInvalidInputError} before the request
 * when a path value is missing, empty, `.` or `..`, or an entry of a
 * comma-separated query list has a comma, and a
 * {@link CloudflarePermissionError} when there is no token. When
 * `abortSignal` aborts, it throws a {@link CloudflareCancelledError}, with the
 * signal's reason as its `cause`.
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
  const { bytes } = await exchange(name, request, options);
  return (bytes.length === 0 ? undefined : parse(bytes)) as Output;
}
