// A string rather than a unique symbol, so that an error that one copy of this
// package's provider threw is read by another copy, such as when a provider
// package and its consumer resolve to different versions.
const ERROR = "@notation/blueprints-core/error/v1";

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

/**
 * Marks `error` as an error of a provider's client, whose `metadata`
 * {@link errorMetadata} reads. A provider's base error class calls it in its
 * constructor.
 */
export function markError(error: object) {
  // Not enumerable, so that it stays out of logs and JSON.
  Object.defineProperty(error, ERROR, { value: true });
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
