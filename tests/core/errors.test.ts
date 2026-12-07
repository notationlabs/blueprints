import { expect, expectTypeOf, test } from "vitest";
import {
  type ErrorEntry,
  type ClientMethod,
  type ErrorMetadata,
  errorMetadata,
  matchError,
} from "@notation/blueprints-core";
import {
  brandError,
  clientMethod,
  markError,
} from "@notation/blueprints-core/internal";

const notFound = {
  kind: "not found",
  code: "10006",
  status: 404,
  message: "The specified bucket does not exist.",
} as const;
const notEmpty = {
  kind: "refused",
  code: "10008",
  status: 409,
  message: "The bucket you tried to delete ({name}) is not empty.",
} as const;
const exists = { kind: "already exists", code: "10004" } as const;
const busy = { kind: "retry", code: "OperationAbortedException" } as const;

const deleteErrors = [notFound, notEmpty] as const;
const createErrors = [exists] as const;
const logErrors = [busy] as const;

type Bucket = { name: string };

const DELETE = "cloudflare DELETE /buckets/{name}";

// A provider's error, which marks itself and gives itself the identifier of
// its call in its constructor, as the providers' base errors do.
class ProviderError extends Error {
  constructor(
    message: string,
    readonly metadata?: ErrorMetadata,
    readonly matched?: ErrorEntry,
    call = DELETE,
  ) {
    super(message);
    markError(this);
    brandError(this, call);
  }
}

const deleteBucket = clientMethod<
  Bucket,
  void,
  (typeof deleteErrors)[number],
  unknown
>(DELETE, async () => {});
const createBucket = clientMethod<
  Bucket,
  Bucket,
  (typeof createErrors)[number],
  unknown
>("cloudflare POST /buckets", async (input) => input);
const createLogGroup = clientMethod<
  { logGroupName: string },
  {},
  (typeof logErrors)[number],
  unknown
>("aws/cloudwatch-logs CreateLogGroup", async () => ({}));

const http = (call: string): ErrorMetadata => ({
  provider: "Cloudflare",
  call,
  method: call.split(" ")[0]!,
  path: "/buckets/b",
});

test("an error's marker is among its keys and its call identifier isn't", () => {
  const error = new ProviderError("x", http("GET /"), notFound);
  expect(Object.keys(error)).toEqual([
    "metadata",
    "matched",
    "@notation/blueprints-core/error/v1",
  ]);
  expect(Object.getOwnPropertySymbols(error)).toEqual([]);
  expect(JSON.stringify(error)).not.toContain("error-call");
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

test("errorMetadata reads a copy of an error's own enumerable properties", () => {
  const metadata = http("GET /");
  const recorded = { ...new ProviderError("x", metadata) };
  expect(errorMetadata(recorded)).toEqual(metadata);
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

test("a method throws what its run throws, as it is", async () => {
  const reason = Object.freeze(new Error("stopped"));
  const method = clientMethod(DELETE, async () => {
    throw reason;
  });
  await expect(method(undefined)).rejects.toBe(reason);
  expect(matchError(reason)).toBeUndefined();
});

test("a method rejects with an error that its run throws before it returns a promise", async () => {
  const thrown = new Error("No token");
  const method = clientMethod(DELETE, () => {
    throw thrown;
  });
  const result = method(undefined);
  expect(result).toBeInstanceOf(Promise);
  await expect(result).rejects.toBe(thrown);
});

test("a method passes its input and options to its run", async () => {
  const method = clientMethod(
    DELETE,
    async (input: number, options?: string) => [input, options],
  );
  expect(await method(1, "o")).toEqual([1, "o"]);
});

test("a client method's brand isn't one of its keys", () => {
  expect(Object.keys(deleteBucket)).toEqual([]);
  expect({ ...deleteBucket }).toEqual({});
});

test("matchError gives the blueprint error that a provider's error matched", () => {
  const error = new ProviderError("x", undefined, notEmpty);
  expect(matchError(error)).toEqual(notEmpty);
  expect(matchError(error, deleteBucket)).toEqual(notEmpty);
});

test("an error that matched no blueprint error has no match", () => {
  const error = new ProviderError("Internal error");
  expect(matchError(error)).toBeUndefined();
  expect(matchError(error, deleteBucket)).toBeUndefined();
});

test("matchError with a call reads only that call's errors", () => {
  const error = new ProviderError("x", undefined, notFound);
  expect(matchError(error, deleteBucket)).toEqual(notFound);
  expect(matchError(error, createBucket)).toBeUndefined();
});

test("matchError with a list of calls reads the errors of any of them", () => {
  const error = new ProviderError("x", undefined, notFound);
  expect(matchError(error, [createBucket, deleteBucket])).toEqual(notFound);
  expect(matchError(error, [createBucket, createLogGroup])).toBeUndefined();
  expect(matchError(error, [])).toBeUndefined();
});

test("errors of the same answer to different calls each match their own call", () => {
  const deleted = new ProviderError("x", undefined, notFound, DELETE);
  const created = new ProviderError(
    "x",
    undefined,
    exists,
    "cloudflare POST /buckets",
  );
  expect(matchError(deleted, deleteBucket)).toEqual(notFound);
  expect(matchError(deleted, createBucket)).toBeUndefined();
  expect(matchError(created, createBucket)).toEqual(exists);
  expect(matchError(created, deleteBucket)).toBeUndefined();
});

test("an error without a call identifier matches nothing", () => {
  const error = Object.assign(new Error("x"), { matched: notFound });
  markError(error);
  expect(matchError(error)).toBeUndefined();
  expect(matchError(error, deleteBucket)).toBeUndefined();
});

test("an error with the identifier under the key of a method's brand matches nothing", () => {
  const error = Object.defineProperties(new Error("x"), {
    matched: { value: notFound, enumerable: true },
    "@notation/blueprints-core/call/v1": { value: DELETE },
  });
  expect(matchError(error)).toBeUndefined();
  expect(matchError(error, deleteBucket)).toBeUndefined();
});

test("matchError doesn't follow the chain of causes", () => {
  const original = new ProviderError("x", undefined, notEmpty);
  const wrapped = new Error("Can't delete", { cause: original });
  expect(matchError(wrapped)).toBeUndefined();
  expect(matchError(wrapped, deleteBucket)).toBeUndefined();
});

test("an error that a method of another copy of the package threw is matched", () => {
  const error = Object.defineProperties(new Error("x"), {
    matched: { value: notFound, enumerable: true },
    "@notation/blueprints-core/error-call/v1": { value: DELETE },
  });
  expect(matchError(error)).toEqual(notFound);
  expect(matchError(error, deleteBucket)).toEqual(notFound);
});

test("a client method or a value that isn't an object matches nothing", () => {
  expect(matchError(deleteBucket)).toBeUndefined();
  expect(matchError("failed")).toBeUndefined();
  expect(matchError(undefined)).toBeUndefined();
});

test("matchError narrows to the errors of the calls it is given", () => {
  const error: unknown = new Error();
  expectTypeOf(matchError(error)).toEqualTypeOf<ErrorEntry | undefined>();
  expectTypeOf(matchError(error, deleteBucket)).toEqualTypeOf<
    typeof notFound | typeof notEmpty | undefined
  >();
  expectTypeOf(matchError(error, [deleteBucket, createLogGroup])).toEqualTypeOf<
    typeof notFound | typeof notEmpty | typeof busy | undefined
  >();
  // A kind or code that none of the calls lists is a type error.
  const known = matchError(error, createBucket);
  // @ts-expect-error
  known?.kind === "not found";
  // @ts-expect-error
  known?.code === "10006";
});

test("a client method carries its input, output and errors in its type", () => {
  expectTypeOf(deleteBucket).toExtend<
    ClientMethod<Bucket, void, (typeof deleteErrors)[number]>
  >();
  expectTypeOf(deleteBucket).parameter(0).toEqualTypeOf<Bucket>();
  expectTypeOf(createBucket).returns.toEqualTypeOf<Promise<Bucket>>();
  // An adapter can read the parts of any client method with a mapped type.
  type Errors<M> = M extends ClientMethod<any, any, infer E> ? E : never;
  expectTypeOf<Errors<typeof createBucket>>().toEqualTypeOf<typeof exists>();
});

test("matchError accepts and narrows the client method of another copy of the package", () => {
  // The ClientMethod declaration of another copy, such as one that a provider
  // package resolves to.
  interface OtherClientMethod<Input, Output, Errors extends ErrorEntry> {
    (input: Input): Promise<Output>;
    readonly "@notation/blueprints-core/call/v1": string;
    readonly "@notation/blueprints-core/errors"?: Errors;
  }
  const other = createBucket as OtherClientMethod<
    Bucket,
    Bucket,
    typeof exists
  >;
  expectTypeOf(other).toExtend<ClientMethod<Bucket, Bucket, typeof exists>>();
  const error: unknown = new Error();
  expectTypeOf(matchError(error, other)).toEqualTypeOf<
    typeof exists | undefined
  >();
  expectTypeOf(matchError(error, [other, deleteBucket])).toEqualTypeOf<
    typeof exists | typeof notFound | typeof notEmpty | undefined
  >();
});
