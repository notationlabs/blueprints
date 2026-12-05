import { expect, expectTypeOf, test } from "vitest";
import {
  type BlueprintError,
  type ClientMethod,
  errorMetadata,
  match,
  matchError,
} from "@notation/blueprints-core";
import {
  type ErrorMetadata,
  clientMethod,
  tagError,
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

const deleteBucket = clientMethod<Bucket, void, (typeof deleteErrors)[number]>(
  "cloudflare/r2 DELETE /buckets/{name}",
  async () => {},
);
const createBucket = clientMethod<
  Bucket,
  Bucket,
  (typeof createErrors)[number]
>("cloudflare/r2 POST /buckets", async (input) => input);
const createLogGroup = clientMethod<
  { logGroupName: string },
  {},
  (typeof logErrors)[number]
>("aws/logs CreateLogGroup", async () => ({}));

const http = (call: string, status: number, code: string): ErrorMetadata => ({
  provider: "Cloudflare",
  service: "r2",
  call,
  method: call.split(" ")[0]!,
  path: "/buckets/b",
  status,
  code,
});

// Tags `error` as a generated client does after its call threw it.
function tag(
  error: unknown,
  call: string,
  entries: readonly BlueprintError[],
  metadata: ErrorMetadata,
) {
  tagError(error, { call, error: match(entries, error), metadata });
  return error;
}

const cloudflare = (status: number, code: string, message: string) =>
  Object.assign(new Error(message), { status, code });

test("a tagged error keeps its class, message and own keys", () => {
  class ProviderError extends Error {
    constructor(
      message: string,
      readonly status: number,
      readonly code: string,
    ) {
      super(message);
    }
  }
  const error = new ProviderError(
    "The bucket you tried to delete (b) is not empty.",
    409,
    "10008",
  );
  const keys = Object.keys(error);
  tag(
    error,
    "cloudflare/r2 DELETE /buckets/{name}",
    deleteErrors,
    http("DELETE /buckets/{name}", 409, "10008"),
  );
  expect(error).toBeInstanceOf(ProviderError);
  expect(error.message).toBe(
    "The bucket you tried to delete (b) is not empty.",
  );
  expect(Object.keys(error)).toEqual(keys);
  expect(JSON.stringify(error)).toBe(
    JSON.stringify({ status: 409, code: "10008" }),
  );
  expect(matchError(error)).toEqual(notEmpty);
});

test("a frozen error is tagged without changing it", () => {
  const error = Object.freeze(
    cloudflare(404, "10006", "The specified bucket does not exist."),
  );
  tag(
    error,
    "cloudflare/r2 DELETE /buckets/{name}",
    deleteErrors,
    http("DELETE /buckets/{name}", 404, "10006"),
  );
  expect(Object.isFrozen(error)).toBe(true);
  expect(matchError(error)).toEqual(notFound);
  expect(errorMetadata(error)).toMatchObject({ status: 404, code: "10006" });
});

test("a value that isn't an object can't be tagged", () => {
  tagError("failed", {
    call: "x",
    error: notFound,
    metadata: http("GET /", 404, "1"),
  });
  expect(matchError("failed")).toBeUndefined();
  expect(errorMetadata("failed")).toBeUndefined();
  expect(matchError(undefined)).toBeUndefined();
});

test("an error that matched no blueprint error has no match, but has metadata", () => {
  const error = tag(
    cloudflare(500, "1", "Internal error"),
    "cloudflare/r2 DELETE /buckets/{name}",
    deleteErrors,
    http("DELETE /buckets/{name}", 500, "1"),
  );
  expect(matchError(error)).toBeUndefined();
  expect(matchError(error, deleteBucket)).toBeUndefined();
  expect(errorMetadata(error)?.call).toBe("DELETE /buckets/{name}");
});

test("matchError with a call reads only that call's tags", () => {
  const error = tag(
    cloudflare(404, "10006", "The specified bucket does not exist."),
    "cloudflare/r2 DELETE /buckets/{name}",
    deleteErrors,
    http("DELETE /buckets/{name}", 404, "10006"),
  );
  expect(matchError(error, deleteBucket)).toEqual(notFound);
  expect(matchError(error, createBucket)).toBeUndefined();
  expect(matchError(error, [createBucket, deleteBucket])).toEqual(notFound);
  expect(matchError(error, [createBucket, createLogGroup])).toBeUndefined();
});

test("an untagged error matches nothing", () => {
  const error = cloudflare(
    404,
    "10006",
    "The specified bucket does not exist.",
  );
  expect(matchError(error)).toBeUndefined();
  expect(matchError(error, deleteBucket)).toBeUndefined();
  expect(errorMetadata(error)).toBeUndefined();
});

test("matchError narrows to the errors of the calls it is given", () => {
  const error: unknown = new Error();
  expectTypeOf(matchError(error)).toEqualTypeOf<BlueprintError | undefined>();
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

test("errorMetadata reads the metadata of an AWS command", () => {
  const metadata: ErrorMetadata = {
    provider: "AWS",
    service: "logs",
    call: "CreateLogGroup",
    command: "CreateLogGroupCommand",
    code: "OperationAbortedException",
    status: 400,
  };
  const error = Object.assign(new Error("A conflicting operation"), {
    name: "OperationAbortedException",
    $metadata: { httpStatusCode: 400 },
  });
  tag(error, "aws/logs CreateLogGroup", logErrors, metadata);
  expect(errorMetadata(error)).toEqual(metadata);
  expect(matchError(error, createLogGroup)).toEqual(busy);
});

test("errorMetadata follows the chain of causes of a wrapped error", () => {
  const metadata = http("DELETE /buckets/{name}", 409, "10008");
  const original = tag(
    cloudflare(
      409,
      "10008",
      "The bucket you tried to delete (b) is not empty.",
    ),
    "cloudflare/r2 DELETE /buckets/{name}",
    deleteErrors,
    metadata,
  );
  const wrapped = new Error("Empty the bucket first", {
    cause: new Error("Can't delete", { cause: original }),
  });
  expect(errorMetadata(wrapped)).toEqual(metadata);
  // matchError reads only the error it is given.
  expect(matchError(wrapped)).toBeUndefined();
});

test("errorMetadata stops at a cycle of causes", () => {
  const a: Error = new Error("a");
  const b = new Error("b", { cause: a });
  Object.defineProperty(a, "cause", { value: b });
  expect(errorMetadata(a)).toBeUndefined();
});

test("a tag written by another copy of the package is read", () => {
  const error = new Error("x");
  const metadata = http("GET /", 500, "1");
  Object.defineProperty(error, Symbol.for("@notation/blueprints-core/tag"), {
    value: { call: "other", error: notFound, metadata },
  });
  expect(matchError(error)).toEqual(notFound);
  expect(errorMetadata(error)).toEqual(metadata);
});
