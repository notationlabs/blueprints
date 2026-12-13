import { setTimeout as sleep } from "node:timers/promises";
import { afterAll } from "vitest";
import {
  AwsError,
  AwsNetworkError,
  CloudFront,
  type CreateFunctionInput,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { credentials, name, region, sdk } from "../helpers.ts";

// The sessions that test CloudFront share the account's rate limits, so a call
// can be throttled after the SDK's own retries. Each method of this client
// makes its call again while CloudFront answers Throttling.
export const cloudfront = new Proxy(new CloudFront({ region, credentials }), {
  get(target, key) {
    const value = Reflect.get(target, key);
    if (typeof value !== "function") return value;
    return (...args: unknown[]) =>
      retryThrottled(() => value.apply(target, args));
  },
});

export async function retryThrottled<T>(call: () => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await call();
    } catch (error) {
      const code =
        (error as { code?: string }).code ?? (error as { name?: string }).name;
      if (attempt < 30 && code === "Throttling") {
        await sleep(5_000 + Math.random() * 10_000);
        continue;
      }
      throw error;
    }
  }
}

/** The bytes of `text`, as a function's code or a test's event object. */
export const bytes = (text: string) => new TextEncoder().encode(text);

/** The text of `code`, a function's code as a read answers it. */
export const text = (code: Uint8Array | undefined) =>
  new TextDecoder().decode(code);

/** The code of a function that passes the request on, marked with `mark`. */
export const code = (mark = "a") =>
  bytes(`function handler(event) { /* ${mark} */ return event.request; }`);

/** An event object of a viewer request, for TestFunction. */
export const event = bytes(
  JSON.stringify({
    version: "1.0",
    context: { eventType: "viewer-request" },
    viewer: { ip: "192.0.2.1" },
    request: {
      method: "GET",
      uri: "/",
      headers: {},
      cookies: {},
      querystring: {},
    },
  }),
);

/** The input of CreateFunction for a new name, with `input` over it. */
export function functionInput(
  input: Partial<CreateFunctionInput> = {},
): CreateFunctionInput {
  return {
    Name: name("fn"),
    FunctionConfig: { Comment: "bp-test", Runtime: "cloudfront-js-2.0" },
    FunctionCode: code(),
    ...input,
  };
}

/**
 * Deletes a function that a test created. Ignores one that doesn't exist, and
 * a name that CloudFront refuses as no function's name.
 */
export async function destroyFunction(Name: string): Promise<void> {
  for (let attempt = 0; ; attempt++) {
    try {
      const { ETag } = await sdk.describeFunction({ Name });
      await sdk.deleteFunction({ Name, IfMatch: ETag });
      return;
    } catch (error) {
      const code = (error as { name?: string }).name;
      if (code === "NoSuchFunctionExists" || code === "MalformedXML") return;
      if (
        attempt < 30 &&
        (code === "Throttling" || code === "PreconditionFailed")
      ) {
        await sleep(5_000);
        continue;
      }
      throw error;
    }
  }
}

/**
 * Registers an afterAll that deletes every function that the returned
 * function creates. The returned function creates a function from
 * `functionInput(input)` and returns CreateFunction's answer.
 * `create.track(name)` registers a function that a test created itself.
 */
export function functions() {
  const names = new Set<string>();
  afterAll(async () => {
    for (const Name of names) await destroyFunction(Name);
  });
  const create = async (input: Partial<CreateFunctionInput> = {}) => {
    const request = functionInput(input);
    names.add(request.Name);
    return cloudfront.createFunction(request);
  };
  create.track = (Name: string) => names.add(Name);
  return create;
}

// Awaits a call that must fail and returns the error that AWS answered with,
// as the call threw it. Throws any other error, and fails when the call
// succeeds.
export async function failure(promise: Promise<unknown>): Promise<AwsError> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof AwsError && !(error instanceof AwsNetworkError)) {
      return error;
    }
    throw error;
  }
  throw new Error("expected the call to fail, but it succeeded");
}

// The client returns the SDK's response as it is. Its output types leave out
// the SDK's `$metadata`.
export function withoutMetadata<T extends object>(response: T): T {
  const { $metadata, ...rest } = response as T & { $metadata?: unknown };
  return rest as T;
}

// The blueprint's error entries that the tests check.
export const noSuchFunction = {
  kind: "not found",
  code: "NoSuchFunctionExists",
  status: 404,
  message: "The specified function does not exist.",
} as const;
export const preconditionFailed = {
  kind: "refused",
  code: "PreconditionFailed",
  status: 412,
  message:
    "The request failed because it didn't meet the preconditions in one or more request-header fields.",
} as const;
export const invalidIfMatch = {
  kind: "invalid input",
  code: "InvalidIfMatchVersion",
  status: 400,
  message: "The If-Match version is missing or not valid for the resource.",
} as const;
export const malformed = {
  kind: "invalid input",
  code: "MalformedXML",
  status: 400,
} as const;
