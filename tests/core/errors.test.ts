import { expect, expectTypeOf, test } from "vitest";
import {
  type BlueprintError,
  type ClientMethod,
  errorMetadata,
  matchError,
} from "@notation/blueprints-core";
import {
  type CallDetails,
  type CallFailure,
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

// A provider's error, which carries its code and status as the providers'
// errors do.
class ProviderError extends Error {
  constructor(
    message: string,
    readonly status?: number,
    readonly code?: string,
  ) {
    super(message);
  }
}

// Gives what a call threw in place of itself, as a provider's client gives a
// new error for each call.
const wrap =
  (details: () => CallDetails) =>
  (error: unknown): CallFailure => ({
    error: new ProviderError(
      error instanceof Error ? error.message : String(error),
      (error as { status?: number }).status,
      (error as { code?: string }).code,
    ),
    details: details(),
  });

const deleteBucket = clientMethod(
  "cloudflare/r2 DELETE /buckets/{name}",
  deleteErrors,
  async (_input: Bucket) => {},
  wrap(noDetails),
);
const createBucket = clientMethod(
  "cloudflare/r2 POST /buckets",
  createErrors,
  async (input: Bucket) => input,
  wrap(noDetails),
);
const createLogGroup = clientMethod(
  "aws/cloudwatch-logs CreateLogGroup",
  logErrors,
  async (_input: { logGroupName: string }): Promise<{}> => ({}),
  wrap(noDetails),
);

const http = (call: string): CallDetails => ({
  provider: "Cloudflare",
  service: "r2",
  call,
  method: call.split(" ")[0]!,
  path: "/buckets/b",
});

// Throws `error` from a client method of `call` whose `fail` gives it as the
// error to throw, with `details`, and returns what the method threw.
async function fail(
  error: object,
  call: string,
  entries: readonly BlueprintError[],
  details: CallDetails,
) {
  const method = clientMethod(
    call,
    entries,
    async () => {
      throw error;
    },
    () => ({ error, details }),
  );
  return method(undefined).catch((e: unknown) => e);
}

test("a method throws the error that fail gives, with its blueprint error and metadata, and keeps its class, message and properties", async () => {
  const thrown = new Error("thrown");
  const given = new ProviderError(
    "The bucket you tried to delete (b) is not empty.",
    409,
    "10008",
  );
  const method = clientMethod(
    "cloudflare/r2 DELETE /buckets/{name}",
    deleteErrors,
    async () => {
      throw thrown;
    },
    (error) => {
      expect(error).toBe(thrown);
      return { error: given, details: http("DELETE /buckets/{name}") };
    },
  );
  const error = await method(undefined).catch((e: unknown) => e);
  expect(error).toBe(given);
  expect(error).toBeInstanceOf(ProviderError);
  expect(given.message).toBe(
    "The bucket you tried to delete (b) is not empty.",
  );
  expect(Object.keys(given)).toEqual(["status", "code", "matched", "metadata"]);
  expect(Object.getOwnPropertySymbols(given)).toEqual([]);
  expect(matchError(given)).toEqual(notEmpty);
  expect(matchError(given, method)).toEqual(notEmpty);
  expect(errorMetadata(given)).toEqual({
    ...http("DELETE /buckets/{name}"),
    status: 409,
    code: "10008",
  });
  // The thrown error is left as it was.
  expect(Object.keys(thrown)).toEqual([]);
  expect(matchError(thrown)).toBeUndefined();
});

test("a method throws the error as it is when fail gives nothing", async () => {
  const reason = Object.freeze(new Error("stopped"));
  const method = clientMethod(
    "x",
    deleteErrors,
    async () => {
      throw reason;
    },
    () => undefined,
  );
  await expect(method(undefined)).rejects.toBe(reason);
  expect(matchError(reason)).toBeUndefined();
  expect(errorMetadata(reason)).toBeUndefined();
});

test("calls that reject with the same error each throw their own, with their own call", async () => {
  // A memoized credentials provider, say, rejects every call with one error.
  const shared = new Error("Could not load credentials");
  const run = async () => {
    throw shared;
  };
  const details = (call: string) => () => http(call);
  const getBucket = clientMethod(
    "cloudflare/r2 GET /buckets/{name}",
    deleteErrors,
    run,
    wrap(details("GET /buckets/{name}")),
  );
  const removeBucket = clientMethod(
    "cloudflare/r2 DELETE /buckets/{name}",
    deleteErrors,
    run,
    wrap(details("DELETE /buckets/{name}")),
  );
  const [got, removed] = await Promise.all([
    getBucket(undefined).catch((e: unknown) => e),
    removeBucket(undefined).catch((e: unknown) => e),
  ]);
  expect(got).not.toBe(removed);
  expect(errorMetadata(got)?.call).toBe("GET /buckets/{name}");
  expect(errorMetadata(removed)?.call).toBe("DELETE /buckets/{name}");
  expect(matchError(got, removeBucket)).toBeUndefined();
  expect(matchError(removed, getBucket)).toBeUndefined();
});

test("a method fails when fail gives an error that another call threw", async () => {
  const error = new ProviderError("Not found", 404, "10006");
  const details = http("DELETE /buckets/{name}");
  await fail(error, "a", deleteErrors, details);
  const again = await fail(error, "b", deleteErrors, details);
  expect(again).toBeInstanceOf(TypeError);
});

test("an error that matched no blueprint error has no match, but has metadata", async () => {
  const error = await fail(
    new ProviderError("Internal error", 500, "1"),
    "cloudflare/r2 DELETE /buckets/{name}",
    deleteErrors,
    http("DELETE /buckets/{name}"),
  );
  expect(matchError(error)).toBeUndefined();
  expect(matchError(error, deleteBucket)).toBeUndefined();
  expect(errorMetadata(error)?.call).toBe("DELETE /buckets/{name}");
});

test("matchError with a call reads only that call's errors", async () => {
  const error = await fail(
    new ProviderError("The specified bucket does not exist.", 404, "10006"),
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

test("an error that no client's method threw matches nothing", () => {
  const error = Object.assign(
    new Error("The specified bucket does not exist."),
    {
      status: 404,
      code: "10006",
      matched: notFound,
      metadata: http("GET /"),
    },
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

test("errorMetadata follows the chain of causes of a wrapped error", async () => {
  const details = http("DELETE /buckets/{name}");
  const original = await fail(
    new ProviderError(
      "The bucket you tried to delete (b) is not empty.",
      409,
      "10008",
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

test("an error without a status has metadata without its code", async () => {
  const details = http("GET /");
  const error = await fail(
    new ProviderError("socket hang up", undefined, "ECONNRESET"),
    "x",
    deleteErrors,
    details,
  );
  expect(errorMetadata(error)).toEqual(details);
});

test("an error that a method of another copy of the package threw is read", () => {
  const metadata = http("GET /");
  const error = Object.defineProperties(new Error("x"), {
    matched: { value: notFound, enumerable: true },
    metadata: { value: metadata, enumerable: true },
    "@notation/blueprints-core/call/v1": {
      value: "cloudflare/r2 DELETE /buckets/{name}",
    },
  });
  expect(matchError(error)).toEqual(notFound);
  expect(matchError(error, deleteBucket)).toEqual(notFound);
  expect(errorMetadata(error)).toEqual(metadata);
});

test("a client method isn't read as an error", () => {
  expect(matchError(deleteBucket)).toBeUndefined();
  expect(errorMetadata(deleteBucket)).toBeUndefined();
});

test("a value that isn't an object matches nothing", () => {
  expect(matchError("failed")).toBeUndefined();
  expect(errorMetadata("failed")).toBeUndefined();
  expect(matchError(undefined)).toBeUndefined();
});
