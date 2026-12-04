import {
  CloudflareError,
  type Message,
} from "../../blueprints/cloudflare/transport.ts";

export const accountId = process.env.CLOUDFLARE_ACCOUNT_ID!;

/** Cloudflare's answer to a call that failed. */
export interface Failure {
  status: number;
  body: unknown;
}

// Awaits a call that must fail and returns Cloudflare's answer. Fails when the
// call succeeds, or throws something other than Cloudflare's answer.
export async function failure(promise: Promise<unknown>): Promise<Failure> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof CloudflareError) {
      return { status: error.status, body: error.body };
    }
    throw error;
  }
  throw new Error("expected the call to fail, but it succeeded");
}

// Awaits a call and returns Cloudflare's answer to it, whether it succeeded or
// failed. A successful call has no status here, because the transport returns
// only the body.
export async function settle<T>(
  promise: Promise<T>,
): Promise<{ ok: true; body: T } | ({ ok: false } & Failure)> {
  try {
    return { ok: true, body: await promise };
  } catch (error) {
    if (error instanceof CloudflareError) {
      return { ok: false, status: error.status, body: error.body };
    }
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
