import { expect } from "vitest";
import type { ErrorEntry } from "@notation/blueprints-core";
import { findErrorEntry } from "@notation/blueprints-core/internal";

/**
 * Asserts that `error` is what a client throws for an answer that matched
 * `entry`, a blueprint error: an error of `Class` itself, not of a subclass,
 * with the entry's code and status, and a message that the entry's message
 * template describes. An entry without a status or a message allows any.
 */
export function expectError(
  error: unknown,
  Class: abstract new (...args: never[]) => Error,
  // The kind is a string, so that an entry written without `as const` fits.
  entry: Omit<ErrorEntry, "kind"> & { readonly kind?: string },
) {
  expect((error as object | null)?.constructor).toBe(Class);
  const { code, status, message } = error as {
    code?: string;
    status?: number;
    message: string;
  };
  expect(code).toBe(entry.code);
  if (entry.status !== undefined) expect(status).toBe(entry.status);
  if (entry.message !== undefined) {
    // A placeholder of the template, such as `{bucket_name}`, matches any
    // text.
    expect(findErrorEntry([entry as ErrorEntry], error), message).toBe(entry);
  }
}
