import { type BlueprintError, describe, match } from "./match.ts";

// The keys are strings rather than unique symbols, so that the ClientMethod of
// one copy of this package is the ClientMethod of another, such as when a
// provider package and its consumer resolve to different versions. The
// version in CALL changes when the identifier of a call does.
const CALL = "@notation/blueprints-core/call/v1";

// Carries a method's errors in its type only. No method has the property.
declare const ERRORS: "@notation/blueprints-core/errors";

/**
 * A method of a Blueprints service client. It carries the identifier of its
 * call, which {@link matchError} compares with the call that threw an error,
 * and the union of the call's blueprint errors in its type, which
 * {@link matchError} narrows to.
 */
export interface ClientMethod<Input, Output, Errors extends BlueprintError> {
  (input: Input): Promise<Output>;
  readonly [CALL]: string;
  readonly [ERRORS]?: Errors;
}

type AnyClientMethod = ClientMethod<never, unknown, BlueprintError>;

type ErrorsOf<M> = M extends ClientMethod<never, unknown, infer E> ? E : never;

/** The details of the call of a Blueprints client that threw an error. */
interface CallMetadata {
  /** The blueprint's provider, such as `Cloudflare`. */
  readonly provider: string;
  /** The service, such as `r2`. */
  readonly service: string;
  /** The call's name as its blueprint writes it. */
  readonly call: string;
}

/** The details of a failed call to a REST API, such as Cloudflare's. */
export interface HttpCallMetadata extends CallMetadata {
  readonly method: string;
  /**
   * The path that the request was sent to, with the values in place, or the
   * call's path template when the error came before a request was sent.
   */
  readonly path: string;
  /** Absent when the request failed before an answer arrived. */
  readonly status?: number;
  readonly code?: string;
}

/** The details of a failed AWS SDK command. */
export interface AwsCallMetadata extends CallMetadata {
  /** The SDK command, such as `CreateLogGroupCommand`. */
  readonly command: string;
  readonly code?: string;
  /** Absent when the request failed before an answer arrived. */
  readonly status?: number;
}

export type ErrorMetadata = HttpCallMetadata | AwsCallMetadata;

/**
 * The properties that a Blueprints client's method gives the error that it
 * throws, which {@link matchError} and {@link errorMetadata} read. A provider's
 * error classes, such as `CloudflareError`, declare them.
 */
export interface CallErrorProperties<
  Metadata extends ErrorMetadata = ErrorMetadata,
> {
  /**
   * The entry of the call's blueprint errors that the error matched, or
   * undefined when it matched none. Absent when no client's method threw the
   * error.
   */
  readonly matched?: BlueprintError;
  /**
   * The details of the call that threw the error. Absent when no client's
   * method threw it.
   */
  readonly metadata?: Metadata;
}

// An error that a client's method threw. It has the identifier of the call
// under the key of the ClientMethod brand, so that matchError compares the two.
type CallError = CallErrorProperties & { readonly [CALL]: string };

const isObject = (value: unknown): value is object =>
  (typeof value === "object" && value !== null) || typeof value === "function";

const isCallError = (error: unknown): error is CallError =>
  isObject(error) &&
  typeof error !== "function" &&
  typeof (error as Partial<CallError>)[CALL] === "string";

/**
 * The details of a failed call that its client gives, without those of the
 * answer.
 */
export type CallDetails =
  | Omit<HttpCallMetadata, "code" | "status">
  | Omit<AwsCallMetadata, "code" | "status">;

/** What a client throws for an error of one of its calls. */
export interface CallFailure {
  /**
   * A new error of the client's provider, which no other call threw. The
   * method gives it the {@link CallErrorProperties}.
   */
  readonly error: object;
  readonly details: CallDetails;
}

/**
 * Makes `run` the {@link ClientMethod} of the call `call`. When `run` throws,
 * the method passes the error to `fail`, which gives the error to throw in its
 * place and the call's details. The method gives that error the entry of
 * `errors` that matches it and its metadata, which is the details with the
 * error's code and status when it has a status, and throws it. When `fail`
 * returns undefined, such as for the reason of an abort signal that every call
 * on the signal throws, the method throws the error as it is.
 *
 * `call` must tell the call apart from every other call of every client.
 */
export function clientMethod<
  Input,
  Output,
  Errors extends BlueprintError,
  Options,
>(
  call: string,
  errors: readonly Errors[],
  run: (input: Input, options?: Options) => Promise<Output>,
  fail: (error: unknown, options?: Options) => CallFailure | undefined,
): ClientMethod<Input, Output, Errors> &
  ((input: Input, options?: Options) => Promise<Output>) {
  const method = async (input: Input, options?: Options) => {
    try {
      return await run(input, options);
    } catch (thrown) {
      const failure = fail(thrown, options);
      if (!failure) throw thrown;
      const { error, details } = failure;
      const { code, status } = describe(error) ?? {};
      // The identifier isn't enumerable, so that it stays out of logs and
      // JSON. Defining the properties throws when another call has already
      // defined them, which `fail` must not let happen.
      Object.defineProperties(error, {
        matched: { value: match(errors, error), enumerable: true },
        metadata: {
          value: {
            ...details,
            ...(status !== undefined && {
              status,
              ...(code !== undefined && { code }),
            }),
          },
          enumerable: true,
        },
        [CALL]: { value: call },
      });
      throw error;
    }
  };
  // The brand isn't enumerable, so that it stays out of `Object.keys` and
  // spreads of the method.
  return Object.defineProperty(method, CALL, {
    value: call,
  }) as typeof method & {
    readonly [CALL]: string;
  };
}

/**
 * Reads the blueprint error that `error` matched, when a Blueprints client's
 * method threw it. Returns undefined when the error matched none of its call's
 * blueprint errors, or when no client's method threw it. It doesn't look at
 * `error.cause`.
 */
export function matchError(error: unknown): BlueprintError | undefined;
/**
 * Reads the blueprint error that `error` matched, when `call` threw it.
 * Returns undefined when another call threw the error, or the error matched
 * none of the call's blueprint errors.
 */
export function matchError<M extends AnyClientMethod>(
  error: unknown,
  call: M,
): ErrorsOf<M> | undefined;
/**
 * Reads the blueprint error that `error` matched, when one of `calls` threw
 * it. Returns undefined when another call threw the error, or the error
 * matched none of the call's blueprint errors.
 */
export function matchError<const M extends readonly AnyClientMethod[]>(
  error: unknown,
  calls: M,
): ErrorsOf<M[number]> | undefined;
export function matchError(
  error: unknown,
  calls?: AnyClientMethod | readonly AnyClientMethod[],
): BlueprintError | undefined {
  if (!isCallError(error)) return undefined;
  if (calls === undefined) return error.matched;
  const list: readonly AnyClientMethod[] =
    typeof calls === "function" ? [calls] : calls;
  return list.some((method) => method[CALL] === error[CALL])
    ? error.matched
    : undefined;
}

/**
 * Reads the details of the call that threw `error`, when a Blueprints client's
 * method threw it. When `error` isn't such an error, such as when it wraps
 * one, it reads them from the errors in its chain of `cause`.
 */
export function errorMetadata(error: unknown): ErrorMetadata | undefined {
  const seen = new Set<unknown>();
  for (let e = error; isObject(e) && !seen.has(e);) {
    seen.add(e);
    if (isCallError(e)) return e.metadata;
    e = (e as { cause?: unknown }).cause;
  }
  return undefined;
}
