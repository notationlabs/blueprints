// The parts of the generated Cloudflare clients that are the same in every
// service. A generated client extends CloudflareClient and makes each of its
// methods with `method`.

import type { ClientOptions, ErrorEntry } from "@notation/blueprints-core";
import { clientMethod } from "@notation/blueprints-core/internal";
import {
  call,
  type CallRequest,
  type Envelope,
  exchange,
} from "./transport.ts";

/** The options of a Cloudflare client. */
export interface CloudflareClientOptions extends ClientOptions {
  /**
   * The API token, or a function that gives it before each call.
   * `CLOUDFLARE_API_TOKEN` from the environment by default. An empty token
   * sends no Authorization header.
   */
  token?: string | (() => string);
  /** The API's URL. Cloudflare's API by default. */
  baseUrl?: string;
  /**
   * How long one request may take, from sending it to reading the whole
   * answer, in milliseconds. 120000 by default. A request that takes longer
   * throws a `CloudflareTimeoutError`. A call's own `requestTimeout`
   * overrides it.
   */
  requestTimeout?: number;
}

/** The options of one call. */
export interface CallOptions {
  /**
   * Stops the call. The call throws a `CloudflareCancelledError`, with the
   * signal's reason as its `cause`.
   */
  abortSignal?: AbortSignal;
  /**
   * How long one request of the call may take, in milliseconds. The client's
   * `requestTimeout` by default.
   */
  requestTimeout?: number;
}

// Reads a client's options. Set by CloudflareClient's static block, so that
// the options stay private and the generated client has no member that isn't
// a method.
let optionsOf: (client: CloudflareClient) => CloudflareClientOptions;

/** A client of a Cloudflare service, which the service's client extends. */
export class CloudflareClient {
  readonly #options: CloudflareClientOptions;

  constructor(options: CloudflareClientOptions = {}) {
    this.#options = { ...options };
  }

  static {
    optionsOf = (client) => client.#options;
  }
}

function transportOptions(
  client: CloudflareClient,
  options: CallOptions | undefined,
  errors: readonly ErrorEntry[],
) {
  const { token, baseUrl, requestTimeout } = optionsOf(client);
  return {
    token: typeof token === "function" ? token() : token,
    baseUrl,
    requestTimeout: options?.requestTimeout ?? requestTimeout,
    abortSignal: options?.abortSignal,
    errors,
  };
}

// Makes the methods of a client, which return what `returned` gives of
// Cloudflare's answer.
const methodOf =
  (returned: (answer: Envelope | undefined) => unknown) =>
  <Input, Output, Errors extends ErrorEntry>(
    client: CloudflareClient,
    name: string,
    errors: readonly Errors[],
    request: (input: Input) => CallRequest,
  ) =>
    // The transport gives the call's errors the same identifier.
    clientMethod<Input, Output, Errors, CallOptions>(
      `cloudflare ${name}`,
      async (input, options) => {
        const answer = await call<Envelope | undefined>(
          name,
          request(input),
          transportOptions(client, options, errors),
        );
        return returned(answer) as Output;
      },
    );

/**
 * Makes a method of a client. The method makes the call `name`, as the
 * transport's `call` does, with the call's blueprint errors, and returns the
 * `result` of Cloudflare's answer. A failed call throws a new error of the
 * class of the kind of its blueprint error, such as
 * `CloudflareNotFoundError`, with the entry and the details of the call. When
 * the signal stops the call, it throws a `CloudflareCancelledError`, and when
 * the client's token function throws, it throws that function's error as it
 * is.
 */
export const method = methodOf((answer) => answer?.result);

/**
 * Makes a method of a client as {@link method} does, for a call whose answer
 * has `result_info`, the cursor of a list's pages, besides `result`. The
 * method returns both, as `{ result, result_info }`.
 */
export const pagedMethod = methodOf((answer) => ({
  result: answer?.result,
  result_info: answer?.result_info,
}));

/**
 * Response headers to return alongside a raw binary body. Each key is a header
 * name, and its value specifies how to parse the header text.
 */
export interface Answer {
  headers: Record<string, "string" | "number" | "boolean">;
  /** Some calls return an octet stream for a file and a JSON result for other values. */
  jsonResult?: true;
}

/**
 * Creates a client method like {@link method}, but for endpoints that return
 * raw bytes (such as a stored value) instead of Cloudflare's JSON envelope.
 * The returned object contains `body` as a `Uint8Array`, plus any response
 * headers configured in `answer` that are present on the response. Numeric
 * headers are parsed as numbers, and boolean headers are `true` only when the
 * header value is `"true"`. Non-2xx responses are still parsed as JSON errors,
 * matching {@link method}.
 */
export const answerMethod = <Input, Output, Errors extends ErrorEntry>(
  client: CloudflareClient,
  name: string,
  errors: readonly Errors[],
  request: (input: Input) => CallRequest,
  answer: Answer,
) =>
  clientMethod<Input, Output, Errors, CallOptions>(
    `cloudflare ${name}`,
    async (input, options) => {
      const response = await exchange(name, request(input), {
        ...transportOptions(client, options, errors),
        answer: answer.jsonResult ? "json-or-bytes" : "bytes",
      });
      if ("result" in response) return response.result as Output;
      const { headers, bytes } = response;
      const output: Record<string, unknown> = { body: bytes };
      for (const [header, type] of Object.entries(answer.headers)) {
        const value = headers.get(header);
        if (value === null) continue;
        output[header] =
          type === "number"
            ? Number(value)
            : type === "boolean"
              ? value === "true"
              : value;
      }
      return output as Output;
    },
  );
