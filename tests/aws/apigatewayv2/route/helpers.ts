import { setTimeout as sleep } from "node:timers/promises";
import { apigw, apis } from "../helpers.ts";

/**
 * Calls `send`, again while API Gateway answers TooManyRequestsException. The
 * control plane allows 10 requests a second to the whole account, which other
 * test files share, and the SDK gives up after three attempts.
 */
export async function throttled<T>(send: () => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await send();
    } catch (error) {
      const code = (error as { code?: string }).code;
      if (code !== "TooManyRequestsException" || attempt >= 20) throw error;
      await sleep(2000 + 1000 * attempt);
    }
  }
}

/**
 * The guarded client of `../helpers.ts`, whose methods retry while API Gateway
 * throttles the account. A method keeps the brand that `matchError` reads.
 */
export const client = new Proxy(apigw, {
  get(target, key, receiver) {
    const value = Reflect.get(target, key, receiver);
    if (typeof key !== "string" || typeof value !== "function") return value;
    const retried = (...args: unknown[]) =>
      throttled(() => value.apply(target, args));
    // The brand is a non-enumerable property with a string key. A function's
    // own `length` and `name` stay the wrapper's.
    for (const property of Reflect.ownKeys(value)) {
      if (property === "length" || property === "name") continue;
      Object.defineProperty(
        retried,
        property,
        Object.getOwnPropertyDescriptor(value, property)!,
      );
    }
    return retried;
  },
}) as typeof apigw;

/** `apis()` of `../helpers.ts`, whose creates retry while throttled. */
export function apiFactory() {
  const create = apis();
  const retried = (...args: Parameters<typeof create>) =>
    throttled(() => create(...args));
  return retried;
}

/** An HTTP_PROXY integration to a public URL, which needs no Lambda function. */
export async function httpIntegration(ApiId: string) {
  const { IntegrationId } = await client.createIntegration({
    ApiId,
    IntegrationType: "HTTP_PROXY",
    IntegrationMethod: "ANY",
    IntegrationUri: "https://example.com",
    PayloadFormatVersion: "1.0",
  });
  return IntegrationId!;
}

/**
 * A JWT authorizer. CreateAuthorizer fetches the issuer's OpenID discovery
 * document, so the issuer must be a real one, such as Google's.
 */
export async function jwtAuthorizer(ApiId: string, Name = "jwt") {
  const { AuthorizerId } = await client.createAuthorizer({
    ApiId,
    AuthorizerType: "JWT",
    Name,
    IdentitySource: ["$request.header.Authorization"],
    JwtConfiguration: {
      Issuer: "https://accounts.google.com",
      Audience: ["bp"],
    },
  });
  return AuthorizerId!;
}

/**
 * A Lambda REQUEST authorizer. CreateAuthorizer doesn't check that the
 * function exists, and no request is sent to the API, so the function needn't.
 */
export async function requestAuthorizer(ApiId: string, Name = "request") {
  const region = process.env.AWS_REGION!;
  const fn = `arn:aws:lambda:${region}:000000000000:function:bp-none`;
  const { AuthorizerId } = await client.createAuthorizer({
    ApiId,
    AuthorizerType: "REQUEST",
    Name,
    AuthorizerPayloadFormatVersion: "2.0",
    EnableSimpleResponses: true,
    IdentitySource: ["$request.header.Authorization"],
    AuthorizerUri: `arn:aws:apigateway:${region}:lambda:path/2015-03-31/functions/${fn}/invocations`,
  });
  return AuthorizerId!;
}
