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
 * call, which {@link matchError} compares with the call that tagged an error,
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

/** What a client attaches to an error that its call threw. */
interface ErrorTag {
  /** The identifier of the call, as its {@link ClientMethod} carries it. */
  readonly call: string;
  /** The call's blueprint error that the error matched, if any. */
  readonly error: BlueprintError | undefined;
  readonly metadata: ErrorMetadata;
}

// The tags by error. Every copy of this package shares the map, so that one
// copy reads the tags that another wrote. A WeakMap tags a frozen error too,
// and leaves every error as it was. The key's version changes when ErrorTag
// does, so that copies that disagree on its shape don't share the map.
const shared = globalThis as { [key: symbol]: WeakMap<object, ErrorTag> };
const tags = (shared[Symbol.for("@notation/blueprints-core/tags/v1")] ??=
  new WeakMap());

const isObject = (value: unknown): value is object =>
  (typeof value === "object" && value !== null) || typeof value === "function";

const tagOf = (error: unknown) =>
  isObject(error) ? tags.get(error) : undefined;

/**
 * The details of a failed call that its client gives, without those of the
 * answer.
 */
export type CallDetails =
  | Omit<HttpCallMetadata, "code" | "status">
  | Omit<AwsCallMetadata, "code" | "status">;

/**
 * Makes `run` the {@link ClientMethod} of the call `call`. When `run` throws,
 * the method tags the error with `call`, the entry of `errors` that matches
 * it, and its metadata, and throws the same error again. The metadata is
 * `details(error)`, with the error's code and status when it has a status.
 * `call` must tell the call apart from every other call of every client.
 *
 * It leaves untagged an error for which `untagged(error, options)` is true,
 * such as an abort reason that every call on one signal throws.
 */
export function clientMethod<
  Input,
  Output,
  Errors extends BlueprintError,
  Options,
>(
  call: string,
  errors: readonly Errors[],
  details: (error: unknown) => CallDetails,
  run: (input: Input, options?: Options) => Promise<Output>,
  untagged?: (error: unknown, options?: Options) => boolean,
): ClientMethod<Input, Output, Errors> &
  ((input: Input, options?: Options) => Promise<Output>) {
  const method = async (input: Input, options?: Options) => {
    try {
      return await run(input, options);
    } catch (error) {
      if (isObject(error) && !untagged?.(error, options)) {
        const { code, status } = describe(error) ?? {};
        tags.set(error, {
          call,
          error: match(errors, error),
          metadata: {
            ...details(error),
            ...(status !== undefined && {
              status,
              ...(code !== undefined && { code }),
            }),
          },
        });
      }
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
 * Reads the blueprint error that a Blueprints client attached to `error`.
 * Returns undefined when the error matched none of its call's blueprint
 * errors, or when no client tagged it. It doesn't look at `error.cause`.
 */
export function matchError(error: unknown): BlueprintError | undefined;
/**
 * Reads the blueprint error that `call` attached to `error`. Returns undefined
 * when another call tagged the error, or the error matched none of the call's
 * blueprint errors.
 */
export function matchError<M extends AnyClientMethod>(
  error: unknown,
  call: M,
): ErrorsOf<M> | undefined;
/**
 * Reads the blueprint error that one of `calls` attached to `error`. Returns
 * undefined when another call tagged the error, or the error matched none of
 * the call's blueprint errors.
 */
export function matchError<const M extends readonly AnyClientMethod[]>(
  error: unknown,
  calls: M,
): ErrorsOf<M[number]> | undefined;
export function matchError(
  error: unknown,
  calls?: AnyClientMethod | readonly AnyClientMethod[],
): BlueprintError | undefined {
  const tag = tagOf(error);
  if (!tag) return undefined;
  if (calls === undefined) return tag.error;
  const list: readonly AnyClientMethod[] =
    typeof calls === "function" ? [calls] : calls;
  return list.some((method) => method[CALL] === tag.call)
    ? tag.error
    : undefined;
}

/**
 * Reads the details of the call that threw `error`, as a Blueprints client
 * attached them. When `error` has none, such as when it wraps a client's
 * error, it reads them from the errors in its chain of `cause`.
 */
export function errorMetadata(error: unknown): ErrorMetadata | undefined {
  const seen = new Set<unknown>();
  for (let e = error; isObject(e) && !seen.has(e);) {
    seen.add(e);
    const tag = tagOf(e);
    if (tag) return tag.metadata;
    e = (e as { cause?: unknown }).cause;
  }
  return undefined;
}
