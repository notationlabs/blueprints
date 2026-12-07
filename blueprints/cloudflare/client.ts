// The parts of the generated Cloudflare clients that are the same in every
// service. A generated client extends CloudflareClient and makes each of its
// methods with the `method` of `serviceMethod`.

import type { BlueprintError } from "@notation/blueprints-core";
import {
  type CallFailure,
  clientMethod,
} from "@notation/blueprints-core/internal";
import {
  call,
  type CallRequest,
  CloudflareError,
  CloudflareNetworkError,
} from "./transport.ts";

/** The options of a Cloudflare client. */
export interface ClientOptions {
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
   * throws a `CloudflareTimeoutError`.
   */
  timeoutMs?: number;
}

/** The options of one call. */
export interface CallOptions {
  /**
   * Stops the call, as it stops fetch. The call throws the signal's reason as
   * it is, without the details of the call.
   */
  signal?: AbortSignal;
}

// Reads a client's options. Set by CloudflareClient's static block, so that
// the options stay private and the generated client has no member that isn't
// a method.
let optionsOf: (client: CloudflareClient) => ClientOptions;

/** A client of a Cloudflare service, which the service's client extends. */
export class CloudflareClient {
  readonly #options: ClientOptions;

  constructor(options: ClientOptions = {}) {
    this.#options = { ...options };
  }

  static {
    optionsOf = (client) => client.#options;
  }
}

// The error that a call throws for `error`: a CloudflareError or
// CloudflareNetworkError as the transport threw it, since the transport makes
// a new one for each call. Any other error came before the request was sent,
// such as a missing token, and is wrapped with the call's path template, such
// as `/accounts/{account_id}`, since no values were put in it. Undefined for
// the reason of the call's abort signal, so that the method throws the reason
// as it is, as fetch does. Every call on the signal throws the same reason, so
// it can't carry the details of one call.
function failure(
  service: string,
  name: string,
  error: unknown,
  signal: AbortSignal | undefined,
): CallFailure | undefined {
  if (signal?.aborted && error === signal.reason) return undefined;
  const [method, template] = name.split(" ") as [string, string];
  const thrown =
    error instanceof CloudflareError || error instanceof CloudflareNetworkError
      ? error
      : new CloudflareNetworkError(
          name,
          template,
          `${name} wasn't sent: ${error instanceof Error ? error.message : String(error)}`,
          { cause: error },
        );
  return {
    error: thrown,
    details: {
      provider: "Cloudflare",
      service,
      call: name,
      method,
      path: thrown.path,
    },
  };
}

/**
 * The function that makes the methods of the client of `service`, such as
 * `r2`. A method makes one call, as the transport's `call` does, and throws a
 * new {@link CloudflareError} or {@link CloudflareNetworkError} for each
 * failed call, with the call's blueprint error and details. When the signal
 * stops the call, it throws the signal's reason as it is.
 */
export const serviceMethod =
  (service: string) =>
  <Input, Output, Errors extends BlueprintError>(
    client: CloudflareClient,
    name: string,
    errors: readonly Errors[],
    request: (input: Input) => CallRequest,
  ) =>
    clientMethod(
      `cloudflare/${service} ${name}`,
      errors,
      (input: Input, options?: CallOptions) => {
        const { token, baseUrl, timeoutMs } = optionsOf(client);
        return call<Output>(name, request(input), {
          token: typeof token === "function" ? token() : token,
          baseUrl,
          timeoutMs,
          signal: options?.signal,
        });
      },
      (error, options) => failure(service, name, error, options?.signal),
    );
