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

import {
  type AwsCallMetadata,
  type ClientOptions,
  type ErrorEntry,
  type ErrorKind,
} from "@notation/blueprints-core";
import {
  brandError,
  clientMethod,
  findErrorEntry,
  markError,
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
export interface AwsClientOptions extends ClientOptions {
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
   * container's or instance's role, by default. A call throws the function's
   * error as it is.
   */
  credentials?: Credentials | (() => Promise<Credentials>);
  /** The service's URL. The region's endpoint by default. */
  endpoint?: string;
  /**
   * How long a request may take, in milliseconds, for a call that doesn't set
   * its own `requestTimeout`. The SDK's default by default. A request that
   * takes longer throws an `AwsNetworkError`.
   */
  requestTimeout?: number;
}

/** The options of one call, as the AWS SDK takes them. */
export interface CallOptions {
  /**
   * Stops the call. The call throws an `AwsCancelledError`, with the SDK's
   * `AbortError` as its `cause`.
   */
  abortSignal?: AbortSignal;
  /**
   * How long the request may take, in milliseconds. The client's
   * `requestTimeout` by default.
   */
  requestTimeout?: number;
}

// The errors that the caller's credentials functions threw, which a call
// throws as they are.
const credentialErrors = new WeakSet<object>();

/**
 * The options that a service's client gives its SDK client: only those that
 * {@link AwsClientOptions} names for it, so that a property that a caller's
 * object has besides them, such as the SDK's `maxAttempts`, doesn't configure
 * it. `requestTimeout` isn't one of them: a call passes it to `send`.
 */
export function sdkOptions({
  region,
  profile,
  credentials,
  endpoint,
}: AwsClientOptions) {
  return {
    region,
    profile,
    credentials:
      typeof credentials === "function"
        ? async () => {
            try {
              return await credentials();
            } catch (error) {
              if (typeof error === "object" && error !== null) {
                credentialErrors.add(error);
              }
              throw error;
            }
          }
        : credentials,
    endpoint,
  };
}

// Whether the SDK threw `error` because it had no credentials: the error of
// the caller's credentials function, or the SDK's own when its default chain
// finds none, which the SDK names `CredentialsProviderError`.
const isCredentialsError = (error: unknown) =>
  typeof error === "object" &&
  error !== null &&
  (credentialErrors.has(error) ||
    (error as { name?: unknown }).name === "CredentialsProviderError");

/** An SDK client of a service, which sends the service's commands. */
export interface SdkClient {
  send(command: never, options?: CallOptions): Promise<unknown>;
}

// Reads a client's SDK client and default request timeout. Set by
// AwsClient's static block, so that they stay private and the generated client
// has no member that isn't a method.
let sdkOf: (client: AwsClient) => SdkClient;
let requestTimeoutOf: (client: AwsClient) => number | undefined;

/**
 * A client of an AWS service, which the service's client extends. `options`
 * gives the `requestTimeout` of the calls that don't set their own.
 */
export class AwsClient {
  readonly #sdk: SdkClient;
  readonly #requestTimeout: number | undefined;

  constructor(sdk: SdkClient, options: AwsClientOptions = {}) {
    this.#sdk = sdk;
    this.#requestTimeout = options.requestTimeout;
  }

  static {
    sdkOf = (client) => client.#sdk;
    requestTimeoutOf = (client) => client.#requestTimeout;
  }
}

interface AwsErrorDetails {
  /** The service of the client, such as `cloudwatch-logs`. */
  service: string;
  call: string;
  message: string;
  status?: number;
  code?: string;
  matched?: ErrorEntry;
}

/**
 * A call to AWS that failed. Its subclasses say why: the kind of the call's
 * blueprint error that AWS's answer matched, such as {@link AwsNotFoundError},
 * or {@link AwsNetworkError} when no answer arrived. An `AwsError` itself is
 * an answer that matched no entry, or an entry of kind `unknown`.
 *
 * `call` is the call's name, such as `CreateLogGroup`, `code` is the error's
 * name in AWS's answer, such as `ResourceNotFoundException`, and `status` is
 * the answer's HTTP status. Both are absent when no answer arrived. `cause` is
 * the error that the SDK threw, so a check of the SDK's class reads
 * `error.cause instanceof ResourceNotFoundException`, and the request's ID is
 * `error.cause.$metadata.requestId`.
 *
 * `matched` is the call's blueprint error that the answer matched, and
 * `metadata` the details of the call, which `matchError` and `errorMetadata`
 * read. Each call throws its own error.
 */
export class AwsError extends Error {
  override name = "AwsError";
  readonly call: string;
  readonly status: number | undefined;
  readonly code: string | undefined;
  readonly matched: ErrorEntry | undefined;
  readonly metadata: AwsCallMetadata;

  constructor(details: AwsErrorDetails, options?: ErrorOptions) {
    const { service, call, message, status, code, matched } = details;
    super(message, options);
    this.call = call;
    this.status = status;
    this.code = code;
    this.matched = matched;
    this.metadata = {
      provider: "AWS",
      service,
      call,
      command: `${call}Command`,
      ...(status !== undefined && {
        status,
        ...(code !== undefined && { code }),
      }),
    };
    markError(this);
    // The same identifier as the client's method, which serviceMethod gives
    // it.
    brandError(this, `aws/${service} ${call}`);
  }
}

/** An answer that matched a blueprint error of kind `not found`. */
export class AwsNotFoundError extends AwsError {
  override name = "AwsNotFoundError";
}

/** An answer that matched a blueprint error of kind `already exists`. */
export class AwsAlreadyExistsError extends AwsError {
  override name = "AwsAlreadyExistsError";
}

/**
 * An answer that matched a blueprint error of kind `refused`: the resource
 * isn't in a state that allows the call.
 */
export class AwsPreconditionError extends AwsError {
  override name = "AwsPreconditionError";
}

/**
 * An answer that matched a blueprint error of kind `retry`: the same call can
 * succeed later.
 */
export class AwsUnavailableError extends AwsError {
  override name = "AwsUnavailableError";
}

/** An answer that matched a blueprint error of kind `quota`. */
export class AwsQuotaExceededError extends AwsError {
  override name = "AwsQuotaExceededError";
}

/** An answer that matched a blueprint error of kind `invalid input`. */
export class AwsInvalidInputError extends AwsError {
  override name = "AwsInvalidInputError";
}

/** An answer that matched a blueprint error of kind `permission`. */
export class AwsPermissionError extends AwsError {
  override name = "AwsPermissionError";
}

/**
 * A call that failed without an answer from AWS, such as when the connection
 * failed or the request took longer than its `requestTimeout`. The request may or may not have reached AWS, so a call
 * that changes something may have changed it.
 */
export class AwsNetworkError extends AwsError {
  override name = "AwsNetworkError";
}

/**
 * A call that its `abortSignal` stopped. A call that changes something may
 * have changed it. `cause` is the SDK's `AbortError`, whose own `cause` is the
 * signal's reason.
 */
export class AwsCancelledError extends AwsError {
  override name = "AwsCancelledError";
}

// The class of an answer that matched an entry of each kind.
const kindClasses: Record<ErrorKind, typeof AwsError> = {
  "not found": AwsNotFoundError,
  "already exists": AwsAlreadyExistsError,
  refused: AwsPreconditionError,
  retry: AwsUnavailableError,
  quota: AwsQuotaExceededError,
  "invalid input": AwsInvalidInputError,
  permission: AwsPermissionError,
  unknown: AwsError,
};

// The error that a call throws for what the SDK threw. An error with the
// status of AWS's answer is of the class of the kind of the entry of `errors`
// that it matches, and any other is an AwsNetworkError.
function failure(
  service: string,
  call: string,
  errors: readonly ErrorEntry[],
  error: unknown,
) {
  const e = (typeof error === "object" && error !== null ? error : {}) as {
    name?: unknown;
    message?: unknown;
    $metadata?: { httpStatusCode?: unknown };
  };
  const status = e.$metadata?.httpStatusCode;
  const message = typeof e.message === "string" ? e.message : String(error);
  if (typeof status !== "number") {
    return new AwsNetworkError(
      {
        service,
        call,
        message: `${call} failed before AWS answered: ${message}`,
      },
      { cause: error },
    );
  }
  const code = String(e.name);
  const matched = findErrorEntry(errors, { code, status, message });
  const Class = kindClasses[matched?.kind ?? "unknown"];
  return new Class(
    { service, call, message, status, code, matched },
    { cause: error },
  );
}

/**
 * The function that makes the methods of the client of `service`, such as
 * `cloudwatch-logs`. A method sends the command that `command` makes from its
 * input with the client's SDK client. A failed call throws a new error of the
 * class of the kind of its blueprint error, such as {@link AwsNotFoundError},
 * with the entry, the details of the call and the SDK's error as its
 * `cause`. When the call's signal stops it, it throws an
 * {@link AwsCancelledError}. When the SDK has no credentials, it throws the
 * error of the client's credentials function, or the SDK's own when it finds
 * none, as it is.
 */
export const serviceMethod =
  (service: string) =>
  <Input, Output, Errors extends ErrorEntry>(
    client: AwsClient,
    name: string,
    errors: readonly Errors[],
    command: (input: Input) => unknown,
  ) =>
    clientMethod<Input, Output, Errors, CallOptions>(
      `aws/${service} ${name}`,
      async (input, options) => {
        const requestTimeout = requestTimeoutOf(client);
        const sent =
          requestTimeout === undefined || options?.requestTimeout !== undefined
            ? options
            : { ...options, requestTimeout };
        try {
          return (await sdkOf(client).send(
            command(input) as never,
            sent,
          )) as Output;
        } catch (error) {
          if (isCredentialsError(error)) throw error;
          // The SDK makes a new AbortError for each call, with the signal's
          // reason as its cause.
          if (
            options?.abortSignal?.aborted &&
            (error as { name?: unknown } | null)?.name === "AbortError"
          ) {
            throw new AwsCancelledError(
              { service, call: name, message: `${name} was cancelled` },
              { cause: error },
            );
          }
          throw failure(service, name, errors, error);
        }
      },
    );
