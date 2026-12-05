// The parts of the generated AWS clients that are the same in every service.
// A generated client extends AwsClient with the type of the SDK client that it
// sends calls with, and makes each of its methods with the `method` of
// `serviceMethod`.

import type { BlueprintError } from "@notation/blueprints-core";
import { clientMethod } from "@notation/blueprints-core/internal";

/** The options of one call, as the AWS SDK takes them. */
export interface CallOptions {
  abortSignal?: AbortSignal;
  requestTimeout?: number;
}

// Reads a client's SDK client. Set by AwsClient's static block, so that the
// SDK client stays private and the generated client has no member that isn't
// a method.
let sdkOf: (client: AwsClient<unknown>) => unknown;

/**
 * A client of an AWS service, which the service's client extends. `Sdk` has
 * the methods of the AWS SDK v3 client that the service's client calls.
 */
export class AwsClient<Sdk> {
  readonly #client: Sdk;

  /** @param options.client An AWS SDK v3 client of the service. */
  constructor(options: { client: Sdk }) {
    this.#client = options.client;
  }

  static {
    sdkOf = (client) => client.#client;
  }
}

/**
 * The function that makes the methods of the client of `service`, such as
 * `logs`, which sends calls with an SDK client of type `Sdk`. A method sends
 * its call with `send` and throws what the SDK throws, tagged with the call's
 * blueprint error and details.
 */
export const serviceMethod =
  <Sdk>(service: string) =>
  <Input, Output, Errors extends BlueprintError>(
    client: AwsClient<Sdk>,
    name: string,
    errors: readonly Errors[],
    send: (sdk: Sdk, input: Input, options?: CallOptions) => Promise<unknown>,
  ) =>
    clientMethod(
      `aws/${service} ${name}`,
      errors,
      () => ({
        provider: "AWS",
        service,
        call: name,
        command: `${name}Command`,
      }),
      (input: Input, options?: CallOptions) =>
        send(sdkOf(client) as Sdk, input, options) as Promise<Output>,
    );
