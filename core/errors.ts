import type { ErrorEntry } from "./match.ts";

// The keys are strings rather than unique symbols, so that the ClientMethod of
// one copy of this package is the ClientMethod of another, and so that an
// error that one copy's provider threw is read by another, such as when a
// provider package and its consumer resolve to different versions. The
// version in a call key changes when the identifier of a call does.
//
// ERROR marks an error of a provider's client, and ERROR_CALL holds the
// identifier of the call that threw it. CALL holds a method's identifier.
const ERROR = "@notation/blueprints-core/error/v1";
const ERROR_CALL = "@notation/blueprints-core/error-call/v1";
const CALL = "@notation/blueprints-core/call/v1";

// Carries a method's errors in its type only. No method has the property.
declare const ERRORS: "@notation/blueprints-core/errors";

/**
 * A method of a Blueprints service client. It carries the identifier of its
 * call, which {@link matchError} compares with the call that threw an error,
 * and the union of the call's blueprint errors in its type, which
 * {@link matchError} narrows to.
 */
export interface ClientMethod<Input, Output, Errors extends ErrorEntry> {
  (input: Input): Promise<Output>;
  readonly [CALL]: string;
  readonly [ERRORS]?: Errors;
}

type AnyClientMethod = ClientMethod<never, unknown, ErrorEntry>;

type ErrorsOf<M> = M extends ClientMethod<never, unknown, infer E> ? E : never;

/** The details of the call of a Blueprints client that threw an error. */
interface CallMetadata {
  /** The blueprint's provider, such as `Cloudflare`. */
  readonly provider: string;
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
  /** The service, such as `cloudwatch-logs`. */
  readonly service: string;
  /** The SDK command, such as `CreateLogGroupCommand`. */
  readonly command: string;
  readonly code?: string;
  /** Absent when the request failed before an answer arrived. */
  readonly status?: number;
}

export type ErrorMetadata = HttpCallMetadata | AwsCallMetadata;

// An error of a provider's client, which its constructor marked with
// `markError`.
type ProviderError = {
  readonly metadata?: ErrorMetadata;
  readonly [ERROR]: true;
};

const isObject = (value: unknown): value is object =>
  (typeof value === "object" && value !== null) || typeof value === "function";

const isProviderError = (error: unknown): error is ProviderError =>
  isObject(error) && (error as Partial<ProviderError>)[ERROR] === true;

// An error of a provider's client that `brandError` gave the identifier of
// its call.
type CallError = {
  readonly matched?: ErrorEntry;
  readonly [ERROR_CALL]: string;
};

const isCallError = (error: unknown): error is CallError =>
  isObject(error) &&
  typeof error !== "function" &&
  typeof (error as Partial<CallError>)[ERROR_CALL] === "string";

/**
 * Marks `error` as an error of a provider's client, whose `metadata`
 * {@link errorMetadata} reads. A provider's base error class calls it in its
 * constructor.
 */
export function markError(error: object) {
  // Enumerable, so that a runtime that records only an error's own enumerable
  // properties, such as @notation/durable, keeps the mark with `metadata`, and
  // errorMetadata reads the recorded error.
  Object.defineProperty(error, ERROR, { value: true, enumerable: true });
}

/**
 * Gives `error` the identifier of the call that throws it, which
 * {@link matchError} compares with a method's, and whose `matched`
 * {@link matchError} reads. A provider's base error class calls it in its
 * constructor, with the identifier that {@link clientMethod} gave the method.
 */
export function brandError(error: object, call: string) {
  // Not enumerable, unlike the mark of markError, so that a recorded copy of
  // the error doesn't keep it and matchError matches only the live error. It
  // also stays out of logs and JSON.
  Object.defineProperty(error, ERROR_CALL, { value: call });
}

/**
 * Makes `run` the {@link ClientMethod} of the call `call`, whose blueprint
 * errors are `Errors`. `run` throws the provider's error for a failed call,
 * which has `call` as its identifier.
 *
 * `call` must tell the call apart from every other call of every client.
 */
export function clientMethod<Input, Output, Errors extends ErrorEntry, Options>(
  call: string,
  run: (input: Input, options?: Options) => Promise<Output>,
): ClientMethod<Input, Output, Errors> &
  ((input: Input, options?: Options) => Promise<Output>) {
  // Async, so that an error that `run` throws before it returns, such as one
  // from the caller's token function, rejects the promise.
  const method = async (input: Input, options?: Options) => run(input, options);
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
export function matchError(error: unknown): ErrorEntry | undefined;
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
): ErrorEntry | undefined {
  if (!isCallError(error)) return undefined;
  if (calls === undefined) return error.matched;
  const list: readonly AnyClientMethod[] =
    typeof calls === "function" ? [calls] : calls;
  return list.some((method) => method[CALL] === error[ERROR_CALL])
    ? error.matched
    : undefined;
}

/**
 * Reads the details of the call that threw `error`, when a Blueprints client
 * threw it. When `error` isn't such an error, such as when it wraps one, it
 * reads them from the errors in its chain of `cause`.
 */
export function errorMetadata(error: unknown): ErrorMetadata | undefined {
  const seen = new Set<unknown>();
  for (let e = error; isObject(e) && !seen.has(e);) {
    seen.add(e);
    if (isProviderError(e)) return e.metadata;
    e = (e as { cause?: unknown }).cause;
  }
  return undefined;
}
