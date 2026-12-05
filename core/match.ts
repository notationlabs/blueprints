import type { ErrorKind } from "@notation/blueprints-schema";

export type { ErrorKind };

/** An error that a blueprint lists for a call. */
export interface BlueprintError {
  readonly kind: ErrorKind;
  /** The provider's code. Absent when the blueprint shows no code. */
  readonly code?: string;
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

// The code, status and message of an error that a provider's client threw. An
// AWS SDK error carries its code in `name` and its status in `$metadata`. Any
// other error carries them in `code` and `status`.
export function describe(error: unknown) {
  if (!error || typeof error !== "object") return undefined;
  const e = error as Record<string, any>;
  const aws = "$metadata" in e;
  const code = aws ? e.name : e.code;
  return {
    code: code == null ? undefined : String(code),
    status: (aws ? e.$metadata?.httpStatusCode : e.status) as
      number | undefined,
    message: typeof e.message === "string" ? e.message : undefined,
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
 * with its code that no other entry describes. An entry without a code
 * describes only an error that has a status and no code, so that it doesn't
 * describe an error that the provider didn't answer with, such as a network
 * failure.
 *
 * In a message template, a placeholder such as `{bucket_name}` matches any
 * text, and the rest matches as written. When several templates match, the one
 * with the most literal text wins, so `Cannot have more than {n} rules` wins
 * over `{reason}`.
 *
 * An AWS SDK error gives its code in `name` and its status in
 * `$metadata.httpStatusCode`. Any other error gives them in `code` and
 * `status`.
 */
export function match<const E extends readonly BlueprintError[]>(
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
  return (
    byMessage[0] ?? candidates.find((entry) => entry.message === undefined)
  );
}
