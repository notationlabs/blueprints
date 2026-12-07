import { expect, expectTypeOf, test } from "vitest";
import {
  type BlueprintError,
  type ClientMethod,
  errorMetadata,
  match,
  matchError,
} from "@notation/blueprints-core";
import {
  type CallDetails,
  clientMethod,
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

const noDetails = (): CallDetails => ({
  provider: "AWS",
  service: "test",
  call: "x",
  command: "xCommand",
});

const deleteBucket = clientMethod(
  "cloudflare/r2 DELETE /buckets/{name}",
  deleteErrors,
  noDetails,
  async (_input: Bucket) => {},
);
const createBucket = clientMethod(
  "cloudflare/r2 POST /buckets",
  createErrors,
  noDetails,
  async (input: Bucket) => input,
);
const createLogGroup = clientMethod(
  "aws/cloudwatch-logs CreateLogGroup",
  logErrors,
  noDetails,
  async (_input: { logGroupName: string }): Promise<{}> => ({}),
);

const http = (call: string): CallDetails => ({
  provider: "Cloudflare",
  service: "r2",
  call,
  method: call.split(" ")[0]!,
  path: "/buckets/b",
});

// Throws `error` from a client method of `call`, which tags it with `details`
// and the code and status that the error has, and returns the error.
async function tag(
  error: unknown,
  call: string,
  entries: readonly BlueprintError[],
  details: CallDetails,
) {
  const method = clientMethod(
    call,
    entries,
    () => details,
    async () => {
      throw error;
    },
  );
  return method(undefined).catch((e: unknown) => e);
}

const cloudflare = (status: number, code: string, message: string) =>
  Object.assign(new Error(message), { status, code });

test("a tagged error keeps its class, message and properties", async () => {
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
  await tag(
    error,
    "cloudflare/r2 DELETE /buckets/{name}",
    deleteErrors,
    http("DELETE /buckets/{name}"),
  );
  expect(error).toBeInstanceOf(ProviderError);
  expect(error.message).toBe(
    "The bucket you tried to delete (b) is not empty.",
  );
  expect(Object.keys(error)).toEqual(keys);
  expect(Object.getOwnPropertySymbols(error)).toEqual([]);
  expect(JSON.stringify(error)).toBe(
    JSON.stringify({ status: 409, code: "10008" }),
  );
  expect(matchError(error)).toEqual(notEmpty);
});

test("a frozen error is tagged without changing it", async () => {
  const error = Object.freeze(
    cloudflare(404, "10006", "The specified bucket does not exist."),
  );
  await tag(
    error,
    "cloudflare/r2 DELETE /buckets/{name}",
    deleteErrors,
    http("DELETE /buckets/{name}"),
  );
  expect(Object.isFrozen(error)).toBe(true);
  expect(matchError(error)).toEqual(notFound);
  expect(errorMetadata(error)).toMatchObject({ status: 404, code: "10006" });
});

test("a value that isn't an object can't be tagged", async () => {
  expect(await tag("failed", "x", deleteErrors, http("GET /"))).toBe("failed");
  expect(matchError("failed")).toBeUndefined();
  expect(errorMetadata("failed")).toBeUndefined();
  expect(matchError(undefined)).toBeUndefined();
});

test("an error that matched no blueprint error has no match, but has metadata", async () => {
  const error = await tag(
    cloudflare(500, "1", "Internal error"),
    "cloudflare/r2 DELETE /buckets/{name}",
    deleteErrors,
    http("DELETE /buckets/{name}"),
  );
  expect(matchError(error)).toBeUndefined();
  expect(matchError(error, deleteBucket)).toBeUndefined();
  expect(errorMetadata(error)?.call).toBe("DELETE /buckets/{name}");
});

test("matchError with a call reads only that call's tags", async () => {
  const error = await tag(
    cloudflare(404, "10006", "The specified bucket does not exist."),
    "cloudflare/r2 DELETE /buckets/{name}",
    deleteErrors,
    http("DELETE /buckets/{name}"),
  );
  expect(matchError(error, deleteBucket)).toEqual(notFound);
  expect(matchError(error, createBucket)).toBeUndefined();
  expect(matchError(error, [createBucket, deleteBucket])).toEqual(notFound);
  expect(matchError(error, [createBucket, createLogGroup])).toBeUndefined();
});

test("a client method's brand isn't one of its keys", () => {
  expect(Object.keys(deleteBucket)).toEqual([]);
  expect({ ...deleteBucket }).toEqual({});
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

test("matchError accepts and narrows the client method of another copy of the package", () => {
  // The ClientMethod declaration of another copy, such as one that a provider
  // package resolves to.
  interface OtherClientMethod<Input, Output, Errors extends BlueprintError> {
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

test("errorMetadata reads the metadata of an AWS command, with the code and status of the SDK's error", async () => {
  const details: CallDetails = {
    provider: "AWS",
    service: "cloudwatch-logs",
    call: "CreateLogGroup",
    command: "CreateLogGroupCommand",
  };
  const error = Object.assign(new Error("A conflicting operation"), {
    name: "OperationAbortedException",
    $metadata: { httpStatusCode: 400 },
  });
  await tag(error, "aws/cloudwatch-logs CreateLogGroup", logErrors, details);
  expect(errorMetadata(error)).toEqual({
    ...details,
    code: "OperationAbortedException",
    status: 400,
  });
  expect(matchError(error, createLogGroup)).toEqual(busy);
});

test("errorMetadata follows the chain of causes of a wrapped error", async () => {
  const details = http("DELETE /buckets/{name}");
  const original = await tag(
    cloudflare(
      409,
      "10008",
      "The bucket you tried to delete (b) is not empty.",
    ),
    "cloudflare/r2 DELETE /buckets/{name}",
    deleteErrors,
    details,
  );
  const wrapped = new Error("Empty the bucket first", {
    cause: new Error("Can't delete", { cause: original }),
  });
  expect(errorMetadata(wrapped)).toEqual({
    ...details,
    status: 409,
    code: "10008",
  });
  // matchError reads only the error it is given.
  expect(matchError(wrapped)).toBeUndefined();
});

test("errorMetadata stops at a cycle of causes", () => {
  const a: Error = new Error("a");
  const b = new Error("b", { cause: a });
  Object.defineProperty(a, "cause", { value: b });
  expect(errorMetadata(a)).toBeUndefined();
});

test("an error without a status is tagged without its code", async () => {
  const details = http("GET /");
  const error = await tag(
    Object.assign(new Error("socket hang up"), { code: "ECONNRESET" }),
    "x",
    deleteErrors,
    details,
  );
  expect(errorMetadata(error)).toEqual(details);
});

test("a tag written by another copy of the package is read", () => {
  const error = Object.freeze(new Error("x"));
  const metadata = http("GET /");
  const tags = (globalThis as Record<symbol, WeakMap<object, unknown>>)[
    Symbol.for("@notation/blueprints-core/tags/v1")
  ]!;
  tags.set(error, { call: "other", error: notFound, metadata });
  expect(matchError(error)).toEqual(notFound);
  expect(errorMetadata(error)).toEqual(metadata);
  expect(Object.getOwnPropertySymbols(error)).toEqual([]);
});
