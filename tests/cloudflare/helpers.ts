import {
  CloudflareError,
  type Message,
} from "../../blueprints/cloudflare/transport.ts";

export const accountId = process.env.CLOUDFLARE_ACCOUNT_ID!;

// Awaits a call that must fail and returns the error that Cloudflare answered
// with, as the call threw it. Fails when the call succeeds, or throws
// something other than Cloudflare's answer, such as a network error.
export async function failure(
  promise: Promise<unknown>,
): Promise<CloudflareError> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof CloudflareError) return error;
    throw error;
  }
  throw new Error("expected the call to fail, but it succeeded");
}

// Awaits a call and returns its body when it succeeds, or the error that
// Cloudflare answered with when it fails.
export async function settle<T>(
  promise: Promise<T>,
): Promise<{ ok: true; body: T } | { ok: false; error: CloudflareError }> {
  try {
    return { ok: true, body: await promise };
  } catch (error) {
    if (error instanceof CloudflareError) return { ok: false, error };
    throw error;
  }
}

/**
 * The `errors` of a failed call's answer, or the answer's text when it isn't
 * JSON. Fails when the answer is JSON without a list of `errors`.
 */
export function errorsOf(body: unknown): Message[] | string {
  if (typeof body === "string") return body;
  const errors = (body as { errors?: unknown } | null)?.errors;
  if (!Array.isArray(errors)) {
    throw new Error(`the answer has no errors: ${JSON.stringify(body)}`);
  }
  return errors;
}

/** The envelope of a successful answer. */
export function ok(result: unknown) {
  return { success: true, errors: [], messages: [], result };
}
