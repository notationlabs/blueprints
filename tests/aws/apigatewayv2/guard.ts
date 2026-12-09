import { ApiGatewayV2 } from "@aws-sdk/client-apigatewayv2";
import { APIGatewayV2 } from "../../../blueprints/aws/apigatewayv2/index.ts";

// Other programs can have APIs in the test account. Every API Gateway call of
// the tests goes through the clients of this module, which refuse a call that
// changes or deletes anything in an API that the test file didn't create. They
// throw before the request is sent. A call whose name starts with `Get` or
// `Export` only reads, and is let through.
//
// Vitest runs each test file in its own module context, so what a file made
// is recorded per file.

/** Thrown, before the request is sent, for a call that the guard refuses. */
export class GuardError extends Error {
  override name = "GuardError";
}

/** An ID in the format of an API's that no API has. */
export const missingApiId = "zzzzzzzzzz";

// The IDs of the APIs that the file's calls created.
const made = new Set<string>([missingApiId]);

const READS = /^(Get|Export)/;
const CREATES = new Set(["CreateApi", "ImportApi"]);

// The ID of the API that a call's input names, from its ApiId or its
// ResourceArn, such as `arn:aws:apigateway:{region}::/apis/{ApiId}/stages/x`.
function apiIdOf(input: Record<string, unknown>): string | undefined {
  if (typeof input.ApiId === "string") return input.ApiId;
  if (typeof input.ResourceArn === "string") {
    return /::\/apis\/([^/]+)/.exec(input.ResourceArn)?.[1];
  }
  return undefined;
}

/** Throws when the call `call` with `input` may not be sent. */
export function check(call: string, input: unknown): void {
  if (READS.test(call) || CREATES.has(call)) return;
  const id = apiIdOf((input ?? {}) as Record<string, unknown>);
  if (id !== undefined && made.has(id)) return;
  throw new GuardError(
    `${call} names the API ${String(id)}, which this test file didn't create, so the tests may not change or delete anything in it`,
  );
}

/** Records the API that a create call answered with. */
export function record(call: string, output: unknown): void {
  if (!CREATES.has(call)) return;
  const id = (output as { ApiId?: unknown } | undefined)?.ApiId;
  if (typeof id === "string") made.add(id);
}

const pascal = (name: string) => name[0]!.toUpperCase() + name.slice(1);

/**
 * The generated client, whose methods check each call before it is sent. A
 * method keeps the brand that `matchError` reads.
 */
export function guardedClient(
  options: ConstructorParameters<typeof APIGatewayV2>[0],
) {
  const client = new APIGatewayV2(options);
  return new Proxy(client, {
    get(target, key, receiver) {
      const value = Reflect.get(target, key, receiver);
      if (typeof key !== "string" || typeof value !== "function") return value;
      const call = pascal(key);
      const guarded = async (input: unknown, ...rest: unknown[]) => {
        check(call, input);
        const output = await value.call(target, input, ...rest);
        record(call, output);
        return output;
      };
      // The brand is a non-enumerable property with a string key. A function's
      // own `length` and `name` stay the wrapper's.
      for (const property of Reflect.ownKeys(value)) {
        if (property === "length" || property === "name") continue;
        Object.defineProperty(
          guarded,
          property,
          Object.getOwnPropertyDescriptor(value, property)!,
        );
      }
      return guarded;
    },
  });
}

/**
 * The AWS SDK's client, for the calls that no blueprint describes, with a
 * middleware that checks each command before it is sent.
 */
export function guardedSdk(options: { region: string }) {
  const sdk = new ApiGatewayV2(options);
  sdk.middlewareStack.add(
    (next, context) => async (args) => {
      const call = context.commandName!.replace(/Command$/, "");
      check(call, args.input);
      const result = await next(args);
      record(call, result.output);
      return result;
    },
    { step: "initialize", name: "blueprintsGuard" },
  );
  return sdk;
}
