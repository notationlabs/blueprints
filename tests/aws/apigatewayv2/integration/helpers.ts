import { setTimeout as sleep } from "node:timers/promises";
import { GetCallerIdentityCommand, STSClient } from "@aws-sdk/client-sts";
import { beforeAll } from "vitest";
import type { CreateIntegrationInput } from "../../../../blueprints/aws/apigatewayv2/index.ts";
import { functions, roles } from "../../lambda/helpers.ts";
import { apigw as guarded, region } from "../helpers.ts";

const sts = new STSClient({ region });

/**
 * Calls `call` until API Gateway stops answering TooManyRequestsException,
 * for up to a minute. The account's control plane allows 10 requests a second
 * in total, which the other test files share.
 */
export async function retrying<T>(call: () => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await call();
    } catch (error) {
      const code = (error as { code?: string }).code;
      if (code !== "TooManyRequestsException" || attempt >= 20) throw error;
      await sleep(3000);
    }
  }
}

/**
 * The guarded client of ../helpers.ts, whose methods retry while API Gateway
 * throttles the account. A method keeps the brand that `matchError` reads.
 */
export const apigw = new Proxy(guarded, {
  get(target, key, receiver) {
    const value = Reflect.get(target, key, receiver);
    if (typeof key !== "string" || typeof value !== "function") return value;
    const method = (...args: unknown[]) =>
      retrying(() => value.apply(target, args));
    // The brand is a non-enumerable property with a string key. A function's
    // own `length` and `name` stay the wrapper's.
    for (const property of Reflect.ownKeys(value)) {
      if (property === "length" || property === "name") continue;
      Object.defineProperty(
        method,
        property,
        Object.getOwnPropertyDescriptor(value, property)!,
      );
    }
    return method;
  },
}) as typeof guarded;

/** A public URL that an HTTP integration can name. Nothing calls it. */
export const URL = "https://example.com/api";

/** The ARN of a role that doesn't exist, in the test account. */
export async function missingRole(): Promise<string> {
  const { Account } = await sts.send(new GetCallerIdentityCommand({}));
  return `arn:aws:iam::${Account}:role/bp-does-not-exist`;
}

/** The ARN of a role in an account other than the test account. */
export const otherAccountRole = "arn:aws:iam::111111111111:role/bp-other";

/**
 * Registers a beforeAll that creates a Node.js function with a role of its
 * own, and returns a getter of the function's ARN and name. Both are deleted
 * after the file's tests.
 */
export function lambdaFunction(label: string) {
  const role = roles();
  const create = functions();
  let made: { FunctionArn: string; FunctionName: string } | undefined;
  beforeAll(async () => {
    const answer = await create(label, await role(label));
    made = {
      FunctionArn: answer.FunctionArn!,
      FunctionName: answer.FunctionName!,
    };
  });
  return () => made!;
}

/** Creates an HTTP API's Lambda proxy integration with the input's other values. */
export function lambdaProxy(
  ApiId: string,
  FunctionArn: string,
  input: Partial<CreateIntegrationInput> = {},
) {
  return apigw.createIntegration({
    ApiId,
    IntegrationType: "AWS_PROXY",
    IntegrationUri: FunctionArn,
    PayloadFormatVersion: "2.0",
    ...input,
  } as CreateIntegrationInput);
}

/** Creates an HTTP API's HTTP proxy integration of URL, with the input's other values. */
export function httpProxy(
  ApiId: string,
  input: Partial<CreateIntegrationInput> = {},
) {
  return apigw.createIntegration({
    ApiId,
    IntegrationType: "HTTP_PROXY",
    IntegrationUri: URL,
    IntegrationMethod: "GET",
    PayloadFormatVersion: "1.0",
    ...input,
  } as CreateIntegrationInput);
}
