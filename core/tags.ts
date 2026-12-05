import { type BlueprintError, match } from "./match.ts";

// The keys are global symbols, so that a copy of this package reads the tags
// that another copy wrote, such as when a provider package and its consumer
// resolve to different versions.
const CALL: unique symbol = Symbol.for("@notation/blueprints-core/call");
const TAG = Symbol.for("@notation/blueprints-core/tag");

// Carries a method's errors in its type only. No method has the property.
declare const ERRORS: unique symbol;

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
  /** The path that the request was sent to, with the values in place. */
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
export interface ErrorTag {
  /** The identifier of the call, as its {@link ClientMethod} carries it. */
  readonly call: string;
  /** The call's blueprint error that the error matched, if any. */
  readonly error: BlueprintError | undefined;
  readonly metadata: ErrorMetadata;
}

// The tags of errors that can't take a property, such as frozen errors.
const frozenTags = new WeakMap<object, ErrorTag>();

const isObject = (value: unknown): value is object =>
  (typeof value === "object" && value !== null) || typeof value === "function";

/**
 * Attaches `tag` to `error` without changing the error otherwise: the error
 * keeps its class, message and enumerable properties. A value that isn't an
 * object, such as a thrown string, can't be tagged.
 */
export function tagError(error: unknown, tag: ErrorTag): void {
  if (!isObject(error)) return;
  try {
    Object.defineProperty(error, TAG, { value: tag, configurable: true });
  } catch {
    // A frozen or sealed error refuses the property. A WeakMap holds its tag,
    // which only this copy of the package can read.
    frozenTags.set(error, tag);
  }
}

function tagOf(error: unknown): ErrorTag | undefined {
  if (!isObject(error)) return undefined;
  return (
    ((error as { [TAG]?: ErrorTag })[TAG] as ErrorTag | undefined) ??
    frozenTags.get(error)
  );
}

/**
 * Runs `run`, a call of a client. When it throws, tags the error with `call`,
 * the entry of `errors` that matches the error, and the error's `metadata`,
 * and throws the same error again.
 */
export async function tagged<Output>(
  call: string,
  errors: readonly BlueprintError[],
  metadata: (error: unknown) => ErrorMetadata,
  run: () => Promise<Output>,
): Promise<Output> {
  try {
    return await run();
  } catch (error) {
    tagError(error, {
      call,
      error: match(errors, error),
      metadata: metadata(error),
    });
    throw error;
  }
}

/**
 * Gives `fn` the identifier of its call, so that it is a
 * {@link ClientMethod}. `call` must tell the call apart from every other call
 * of every client, and the client must tag the errors that `fn` throws with
 * the same identifier.
 */
export function clientMethod<
  Input,
  Output,
  Errors extends BlueprintError,
  Options = never,
>(
  call: string,
  fn: (input: Input, options?: Options) => Promise<Output>,
): ClientMethod<Input, Output, Errors> &
  ((input: Input, options?: Options) => Promise<Output>) {
  Object.defineProperty(fn, CALL, { value: call });
  return fn as ClientMethod<Input, Output, Errors> &
    ((input: Input, options?: Options) => Promise<Output>);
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
