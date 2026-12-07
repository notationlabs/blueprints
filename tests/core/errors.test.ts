import { expect, test } from "vitest";
import { type ErrorMetadata, errorMetadata } from "@notation/blueprints-core";
import { markError } from "@notation/blueprints-core/internal";

// A provider's error, which marks itself in its constructor, as the
// providers' base errors do.
class ProviderError extends Error {
  constructor(
    message: string,
    readonly metadata?: ErrorMetadata,
  ) {
    super(message);
    markError(this);
  }
}

const http = (call: string): ErrorMetadata => ({
  provider: "Cloudflare",
  call,
  method: call.split(" ")[0]!,
  path: "/buckets/b",
});

test("an error's marker isn't one of its keys", () => {
  const error = new ProviderError("x", http("GET /"));
  expect(Object.keys(error)).toEqual(["metadata"]);
  expect(Object.getOwnPropertySymbols(error)).toEqual([]);
  expect(JSON.stringify(error)).not.toContain("blueprints-core");
});

test("an error of a provider gives its metadata", () => {
  const metadata = { ...http("DELETE /buckets/{name}"), status: 409 };
  const error = new ProviderError("x", metadata);
  expect(errorMetadata(error)).toEqual(metadata);
});

test("an error without the marker has no metadata", () => {
  const error = Object.assign(new Error("x"), { metadata: http("GET /") });
  expect(errorMetadata(error)).toBeUndefined();
});

test("errorMetadata follows the chain of causes of a wrapped error", () => {
  const metadata = { ...http("DELETE /buckets/{name}"), status: 409 };
  const original = new ProviderError("x", metadata);
  const wrapped = new Error("Empty the bucket first", {
    cause: new Error("Can't delete", { cause: original }),
  });
  expect(errorMetadata(wrapped)).toEqual(metadata);
});

test("errorMetadata stops at a cycle of causes", () => {
  const a: Error = new Error("a");
  const b = new Error("b", { cause: a });
  Object.defineProperty(a, "cause", { value: b });
  expect(errorMetadata(a)).toBeUndefined();
});

test("an error that another copy of the package marked is read", () => {
  const metadata = http("GET /");
  const error = Object.defineProperties(new Error("x"), {
    metadata: { value: metadata, enumerable: true },
    "@notation/blueprints-core/error/v1": { value: true },
  });
  expect(errorMetadata(error)).toEqual(metadata);
});

test("a value that isn't an object has no metadata", () => {
  expect(errorMetadata("failed")).toBeUndefined();
  expect(errorMetadata(undefined)).toBeUndefined();
});
