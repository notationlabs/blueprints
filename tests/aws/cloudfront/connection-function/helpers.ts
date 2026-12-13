import { setTimeout as sleep } from "node:timers/promises";
import { afterAll } from "vitest";
import {
  AwsError,
  AwsNetworkError,
  CloudFront,
  type CreateConnectionFunctionInput,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { credentials, name, region, sdk } from "../helpers.ts";

export const cloudfront = new CloudFront({ region, credentials });

/** The bytes of `text`, as the calls take code and connection objects. */
export const bytes = (text: string) => new TextEncoder().encode(text);

/** The text of the bytes that GetConnectionFunction answers. */
export const text = (data: Uint8Array | undefined) =>
  new TextDecoder().decode(data);

/** Code that allows every connection. */
export const ALLOW =
  "function connectionHandler(connection) { connection.allow(); }";
/** Code that logs the client's IP address and denies the connection. */
export const DENY =
  "function connectionHandler(connection) { console.log('ip ' + connection.clientIp); connection.deny(); }";

/** A connection object that TestConnectionFunction runs the function with. */
export const CONNECTION = bytes(
  JSON.stringify({ connectionId: "test", clientIp: "203.0.113.42" }),
);

/** The only runtime that connection functions accept. */
export const config = (Comment = "bp-test") => ({
  Comment,
  Runtime: "cloudfront-js-2.0" as const,
});

/**
 * Makes the call that `call` starts, again while CloudFront answers
 * Throttling. Other sessions share the account's rate limits.
 */
export async function unthrottled<T>(call: () => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await call();
    } catch (error) {
      const code =
        (error as { code?: string }).code ?? (error as { name?: string }).name;
      if (code !== "Throttling" || attempt >= 20) throw error;
      await sleep(2000 + Math.random() * 3000);
    }
  }
}

/**
 * Deletes a connection function that a test created. Ignores one that doesn't
 * exist.
 */
export async function destroyConnectionFunction(Id: string): Promise<void> {
  try {
    await unthrottled(async () => {
      const { ETag } = await sdk.describeConnectionFunction({ Identifier: Id });
      await sdk.deleteConnectionFunction({ Id, IfMatch: ETag });
    });
  } catch (error) {
    if ((error as { name?: string }).name === "EntityNotFound") return;
    throw error;
  }
}

/**
 * Registers an afterAll that deletes every connection function that the
 * returned function creates. The function creates one with a new name, the
 * code ALLOW and `config()`, overridden by `input`, and returns
 * CreateConnectionFunction's answer. `create.track(id)` registers a function
 * that a test created itself.
 */
export function connectionFunctions() {
  const ids = new Set<string>();
  afterAll(async () => {
    const errors: unknown[] = [];
    for (const id of ids) {
      await destroyConnectionFunction(id).catch((error) => errors.push(error));
    }
    if (errors.length) throw new AggregateError(errors);
  });
  const create = async (input: Partial<CreateConnectionFunctionInput> = {}) => {
    const answer = await unthrottled(() =>
      cloudfront.createConnectionFunction({
        Name: name("cfn"),
        ConnectionFunctionConfig: config(),
        ConnectionFunctionCode: bytes(ALLOW),
        ...input,
      }),
    );
    ids.add(answer.ConnectionFunctionSummary!.Id);
    return answer;
  };
  create.track = (id: string) => ids.add(id);
  create.destroy = async (id: string) => {
    await destroyConnectionFunction(id);
    ids.delete(id);
  };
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
