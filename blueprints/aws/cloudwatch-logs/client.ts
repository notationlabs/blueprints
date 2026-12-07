// Generated from blueprints/aws/client.ts by `pok generate`. Do not edit.

// The parts of the generated AWS clients that are the same in every service.
// A generated client extends AwsClient, passing it an SDK client of its
// service that it builds from its options, and makes each of its methods with
// the `method` of `serviceMethod`.
//
// Each AWS service is its own package, such as `@notation/blueprints-aws-cloudwatch-logs`
// in `blueprints/aws/cloudwatch-logs`, and `pok generate` copies this module into each
// one as `client.ts`. Nothing here names the SDK's types, so that the
// packages' declarations don't depend on the SDK's.

import type {
  AwsCallMetadata,
  BlueprintError,
  CallErrorProperties,
} from "@notation/blueprints-core";
import {
  type CallFailure,
  clientMethod,
} from "@notation/blueprints-core/internal";

/** The credentials of an AWS identity. */
export interface Credentials {
  accessKeyId: string;
  secretAccessKey: string;
  sessionToken?: string;
  /** When the credentials stop working. The SDK asks for new ones before. */
  expiration?: Date;
}

/**
 * The options of an AWS client. On Node, the SDK reads a region and
 * credentials that the options don't give from the environment and the shared
 * config files. Workers and browsers have neither, so a client there must be
 * given `region` and `credentials`.
 */
export interface ClientOptions {
  /**
   * The region, such as `us-east-1`. On Node, `AWS_REGION` from the
   * environment, or the profile's region in the shared config files, by
   * default.
   */
  region?: string;
  /**
   * The profile of the shared config and credentials files that the region and
   * credentials are read from. On Node, `AWS_PROFILE` from the environment, or
   * `default`, by default. Only Node has the files.
   */
  profile?: string;
  /**
   * The credentials, or a function that gives them. On Node, the SDK's default
   * chain, which reads the environment, the shared config files, SSO, and the
   * container's or instance's role, by default.
   */
  credentials?: Credentials | (() => Promise<Credentials>);
  /** The service's URL. The region's endpoint by default. */
  endpoint?: string;
}

/** The options of one call, as the AWS SDK takes them. */
export interface CallOptions {
  /**
   * Stops the call. The call throws the SDK's `AbortError` as it is, without
   * the details of the call.
   */
  abortSignal?: AbortSignal;
  /** How long the request may take, in milliseconds. */
  requestTimeout?: number;
}

/** An SDK client of a service, which sends the service's commands. */
export interface SdkClient {
  send(command: never, options?: CallOptions): Promise<unknown>;
}

// Reads a client's SDK client. Set by AwsClient's static block, so that the
// SDK client stays private and the generated client has no member that isn't
// a method.
let sdkOf: (client: AwsClient) => SdkClient;

/** A client of an AWS service, which the service's client extends. */
export class AwsClient {
  readonly #sdk: SdkClient;

  constructor(sdk: SdkClient) {
    this.#sdk = sdk;
  }

  static {
    sdkOf = (client) => client.#sdk;
  }
}

/**
 * AWS's answer to a call that failed. `call` is the call's name, such as
 * `CreateLogGroup`, `code` is the error's name in AWS's answer, such as
 * `ResourceNotFoundException`, and `status` is the answer's HTTP status.
 * `cause` is the error that the SDK threw, so a check of the SDK's class reads
 * `error.cause instanceof ResourceNotFoundException`, and the request's ID is
 * `error.cause.$metadata.requestId`.
 *
 * `matched` and `metadata` are the call's blueprint error that the error
 * matched and the details of the call, which `matchError` and
 * `errorMetadata` read. Each call throws its own error.
 */
export class AwsError
  extends Error
  implements CallErrorProperties<AwsCallMetadata>
{
  override name = "AwsError";
  declare readonly matched?: BlueprintError;
  declare readonly metadata?: AwsCallMetadata;

  constructor(
    readonly call: string,
    readonly status: number,
    readonly code: string,
    message: string,
    options?: { cause?: unknown },
  ) {
    super(message, options);
  }
}

/**
 * A call that failed without an answer from AWS, such as when the connection
 * failed, the SDK found no credentials, or the request took longer than its
 * `requestTimeout`. The request may or may not have reached AWS, so a call
 * that changes something may have changed it. `call`, `matched` and
 * `metadata` are as in {@link AwsError}. `cause` is the error that the SDK
 * threw.
 */
export class AwsNetworkError
  extends Error
  implements CallErrorProperties<AwsCallMetadata>
{
  override name = "AwsNetworkError";
  declare readonly matched?: BlueprintError;
  declare readonly metadata?: AwsCallMetadata;

  constructor(
    readonly call: string,
    message: string,
    options?: { cause?: unknown },
  ) {
    super(message, options);
  }
}

// The error that a call throws for what the SDK threw. An error with the
// status of AWS's answer is an AwsError, and any other is an AwsNetworkError.
// Undefined for the AbortError that the SDK throws when the call's signal
// stops it, so that the method throws the AbortError as it is and a check of
// its name still works. The SDK makes a new one for each call, with the
// signal's reason as its cause.
function failure(
  service: string,
  name: string,
  error: unknown,
  signal: AbortSignal | undefined,
): CallFailure | undefined {
  const e = (typeof error === "object" && error !== null ? error : {}) as {
    name?: unknown;
    message?: unknown;
    $metadata?: { httpStatusCode?: unknown };
  };
  if (signal?.aborted && e.name === "AbortError") return undefined;
  const status = e.$metadata?.httpStatusCode;
  const message = typeof e.message === "string" ? e.message : String(error);
  const thrown =
    typeof status === "number"
      ? new AwsError(name, status, String(e.name), message, { cause: error })
      : new AwsNetworkError(
          name,
          `${name} failed before AWS answered: ${message}`,
          { cause: error },
        );
  return {
    error: thrown,
    details: {
      provider: "AWS",
      service,
      call: name,
      command: `${name}Command`,
    },
  };
}

/**
 * The function that makes the methods of the client of `service`, such as
 * `cloudwatch-logs`. A method sends the command that `command` makes from its
 * input with the client's SDK client, and throws a new {@link AwsError} or
 * {@link AwsNetworkError} for each failed call, with the call's blueprint
 * error and details.
 */
export const serviceMethod =
  (service: string) =>
  <Input, Output, Errors extends BlueprintError>(
    client: AwsClient,
    name: string,
    errors: readonly Errors[],
    command: (input: Input) => unknown,
  ) =>
    clientMethod(
      `aws/${service} ${name}`,
      errors,
      (input: Input, options?: CallOptions) =>
        sdkOf(client).send(command(input) as never, options) as Promise<Output>,
      (error, options) => failure(service, name, error, options?.abortSignal),
    );
