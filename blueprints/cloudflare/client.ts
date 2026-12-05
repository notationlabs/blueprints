// The parts of the generated Cloudflare clients that are the same in every
// service. A generated client extends CloudflareClient and makes each of its
// methods with the `method` of `serviceMethod`.

import type { BlueprintError } from "@notation/blueprints-core";
import {
  type CallDetails,
  clientMethod,
} from "@notation/blueprints-core/internal";
import {
  call,
  type CallRequest,
  CloudflareError,
  CloudflareNetworkError,
  methodOf,
} from "./transport.ts";

/** The options of a Cloudflare client. */
export interface ClientOptions {
  /**
   * The API token, or a function that gives it before each call.
   * `CLOUDFLARE_API_TOKEN` from the environment by default.
   */
  token?: string | (() => string);
  /** The API's URL. Cloudflare's API by default. */
  baseUrl?: string;
  /** How long one request may take, as the transport's `timeoutMs` says. */
  timeoutMs?: number;
}

/** The options of one call. */
export interface CallOptions {
  /** Stops the call, as it stops fetch. The call throws the signal's reason. */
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

// The details of a failed call. An error that came before the request was
// sent, such as a missing token, has the call's path with its names.
function details(service: string, name: string, error: unknown): CallDetails {
  const sent =
    error instanceof CloudflareError || error instanceof CloudflareNetworkError;
  return {
    provider: "Cloudflare",
    service,
    call: name,
    method: methodOf(name),
    path: sent ? error.path : name.slice(methodOf(name).length + 1),
  };
}

/**
 * The function that makes the methods of the client of `service`, such as
 * `r2`. A method makes one call, as the transport's `call` does, and throws
 * what `call` throws, tagged with the call's blueprint error and details. The
 * signal's reason, when the signal stops the call, isn't tagged.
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
      (error) => details(service, name, error),
      (input: Input, options?: CallOptions) => {
        const { token, baseUrl, timeoutMs } = optionsOf(client);
        return call<Output>(name, request(input), {
          token: typeof token === "function" ? token() : token,
          baseUrl,
          timeoutMs,
          signal: options?.signal,
        });
      },
      // The abort reason is the same error for every call on the signal, so
      // a tag would say only which of them stopped last.
      (error, options) =>
        options?.signal?.aborted === true && error === options.signal.reason,
    );
