import type { ErrorKind } from "@notation/blueprints-schema";

export type { ErrorKind };

/** An error that a blueprint lists for a call. */
export interface ErrorEntry {
  readonly kind: ErrorKind;
  /**
   * The provider's code. Absent when the blueprint shows no code: with a
   * `message`, the error has no code; with only a `status`, its code isn't
   * known unless the entry has `withoutCode`.
   */
  readonly code?: string;
  /**
   * Set on an entry with only a `status` when the provider's answer is known to
   * have no code, such as an HTML page from a proxy.
   */
  readonly withoutCode?: true;
  readonly status?: number;
  /** A template of the provider's message, such as `Bucket {name} is not empty`. */
  readonly message?: string;
  /**
   * Whether a call that returned the error can have changed the resource:
   * `true` when it can, `false` when it changed nothing. Absent when the
   * blueprint doesn't say.
   */
  readonly callMayHaveApplied?: boolean;
}

// The code, status and message of an error that a provider's client threw.
export function describe(error: unknown) {
  if (!error || typeof error !== "object") return undefined;
  const { code, status, message } = error as Record<string, unknown>;
  return {
    code: code == null ? undefined : String(code),
    status: typeof status === "number" ? status : undefined,
    message: typeof message === "string" ? message : undefined,
  };
}

const PLACEHOLDER = /\{[A-Za-z_][A-Za-z0-9_]*\}/;

// A template's placeholders match any text. The rest matches as written.
function templatePattern(template: string) {
  const literal = template
    .split(PLACEHOLDER)
    .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  return new RegExp(`^${literal.join("[\\s\\S]*?")}$`);
}

const literalLength = (template: string) =>
  template.split(PLACEHOLDER).join("").length;

/**
 * The entry of `entries` that describes `error`, or undefined when no entry
 * does. An entry describes the error when its code and status are the error's,
 * and its message template matches the error's message. An entry without a
 * status matches any status. An entry without a message describes every error
 * with its code that no other entry describes. An entry with a message and no
 * code describes only an error that has a status and no code.
 *
 * An entry with a status and neither a code nor a message describes any error
 * with its status, whatever the error's code, when no entry with a code or a
 * message describes the error. The blueprint doesn't know the code of such an
 * error, so the entry doesn't say that it has none. When the entry has
 * `withoutCode`, the error is known to have none, and the entry describes only
 * an error without a code, for which it wins over an entry that does not say.
 *
 * An entry never describes an error without a status, such as a network
 * failure, unless the entry has the error's code: the provider didn't answer
 * with it.
 *
 * In a message template, a placeholder such as `{bucket_name}` matches any
 * text, and the rest matches as written. When several templates match, the one
 * with the most literal text wins, so `Cannot have more than {n} rules` wins
 * over `{reason}`.
 *
 * The error gives its code in `code` and its status in `status`, as the
 * errors of the providers' clients, such as `CloudflareError` and `AwsError`,
 * do.
 */
export function findErrorEntry<const E extends readonly ErrorEntry[]>(
  entries: E,
  error: unknown,
): E[number] | undefined {
  const actual = describe(error);
  if (!actual) return undefined;
  const hasStatus = typeof actual.status === "number";
  const candidates = entries.filter(
    (entry) =>
      (entry.code !== undefined || entry.message !== undefined) &&
      entry.code === actual.code &&
      (entry.code !== undefined || hasStatus) &&
      (entry.status === undefined || entry.status === actual.status),
  );
  const byMessage = candidates
    .filter(
      (entry) =>
        entry.message !== undefined &&
        actual.message !== undefined &&
        templatePattern(entry.message).test(actual.message),
    )
    .sort((a, b) => literalLength(b.message!) - literalLength(a.message!));
  // These match by status alone.
  const byStatus = entries.filter(
    (entry) =>
      entry.code === undefined &&
      entry.message === undefined &&
      entry.status !== undefined &&
      entry.status === actual.status &&
      (!entry.withoutCode || actual.code === undefined),
  );
  return (
    byMessage[0] ??
    candidates.find((entry) => entry.message === undefined) ??
    byStatus.find((entry) => entry.withoutCode) ??
    byStatus[0]
  );
}
