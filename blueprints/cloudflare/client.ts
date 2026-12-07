// The parts of the generated Cloudflare clients that are the same in every
// service. A generated client extends CloudflareClient and makes each of its
// methods with the `method` of `serviceMethod`.

import type { BlueprintError } from "@notation/blueprints-core";
import { clientMethod } from "@notation/blueprints-core/internal";
import { call, type CallRequest } from "./transport.ts";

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

/**
 * The function that makes the methods of the client of `service`, such as
 * `r2`. A method makes one call, as the transport's `call` does, with the
 * call's blueprint errors, so a failed call throws a new error of the class of
 * the kind of its blueprint error, such as `CloudflareNotFoundError`, with
 * the entry and the details of the call. When the signal stops the call, it
 * throws the signal's reason as it is, and when the client's token function
 * throws, it throws that function's error as it is.
 */
export const serviceMethod =
  (service: string) =>
  <Input, Output, Errors extends BlueprintError>(
    client: CloudflareClient,
    name: string,
    errors: readonly Errors[],
    request: (input: Input) => CallRequest,
  ) =>
    // The transport gives the call's errors the same identifier.
    clientMethod<Input, Output, Errors, CallOptions>(
      `cloudflare/${service} ${name}`,
      (input, options) => {
        const { token, baseUrl, timeoutMs } = optionsOf(client);
        return call<Output>(name, request(input), {
          token: typeof token === "function" ? token() : token,
          baseUrl,
          timeoutMs,
          signal: options?.signal,
          errors,
          service,
        });
      },
    );
