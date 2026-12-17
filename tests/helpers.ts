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

/**
 * Checks every response for the field names and exact string values in
 * `sent`. Include distinctive numbers in `numbers` to check for them under
 * other names, including durations that the provider converts to milliseconds.
 */
export function expectLeftOut(
  answers: Record<string, unknown>,
  sent: Record<string, unknown>,
  numbers: readonly number[] = [],
) {
  const found: string[] = [];
  const visit = (value: unknown, at: string) => {
    if (typeof value === "number" && numbers.includes(value)) {
      found.push(`${at} contains a submitted or converted number`);
    }
    for (const [name, text] of Object.entries(sent)) {
      if (typeof text === "string" && value === text) {
        found.push(`${at} is the value of ${name}`);
      }
    }
    if (!value || typeof value !== "object" || ArrayBuffer.isView(value)) {
      return;
    }
    for (const [key, child] of Object.entries(value)) {
      if (!Array.isArray(value) && key in sent) {
        found.push(`${at}.${key} has the name of a field`);
      }
      visit(child, `${at}.${key}`);
    }
  };
  for (const [call, answer] of Object.entries(answers)) {
    // A call that answers without a body has no answer to check, which the
    // test should say by leaving the call out.
    expect(answer, `${call} has an answer`).toBeDefined();
    visit(answer, call);
  }
  expect(found.length, found.join("\n")).toBe(0);
}
