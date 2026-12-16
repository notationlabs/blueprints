import { setTimeout as sleep } from "node:timers/promises";
import { afterAll } from "vitest";
import {
  AwsUnavailableError,
  CloudFront,
  type CreateResponseHeadersPolicyInput,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { credentials, name, region, sdk } from "../helpers.ts";

export { failure, withoutMetadata } from "../distribution/helpers.ts";

/**
 * Returns `client` with each method retried while CloudFront answers
 * `Throttling`, which it does when the lanes that share the account call it
 * too often. A throttled call has no effect, so retrying it doesn't change
 * what the test shows.
 */
export function retryingThrottled<T extends object>(client: T): T {
  return new Proxy(client, {
    get(target, key, receiver) {
      const value = Reflect.get(target, key, receiver);
      if (typeof value !== "function") return value;
      return async (...args: unknown[]) => {
        for (let attempt = 0; ; attempt++) {
          try {
            return await value.apply(target, args);
          } catch (error) {
            // The generated client throws AwsUnavailableError, and the SDK
            // an error named Throttling.
            const throttled =
              error instanceof AwsUnavailableError ||
              (error as { name?: string }).name === "Throttling";
            if (!throttled || attempt >= 8) throw error;
            await sleep(1000 * 2 ** Math.min(attempt, 4));
          }
        }
      };
    },
  });
}

export const cloudfront = retryingThrottled(
  new CloudFront({ region, credentials }),
);
const raw = retryingThrottled(sdk);

/** A policy's config, as CreateResponseHeadersPolicy takes it. */
export type Config = NonNullable<
  CreateResponseHeadersPolicyInput["ResponseHeadersPolicyConfig"]
>;

/** The ETag that CloudFront gives each new policy. */
export const FIRST_ETAG = "E23ZP02F085DFQ";

/** A UUID that is no policy's Id. */
export const MISSING_ID = "00000000-0000-0000-0000-000000000000";

/** The ID of the managed response headers policy SecurityHeadersPolicy. */
export const SECURITY_HEADERS_POLICY = "67f7725c-6f97-4210-82d7-5512b31e9d03";

/** A Server-Timing config that turns the header off. */
export const NO_SERVER_TIMING = { Enabled: false } as const;

/**
 * A config with a new name and the Server-Timing header turned off, the
 * smallest config that CloudFront accepts, with `overrides` on top.
 */
export function config(overrides: Partial<Config> = {}): Config {
  return {
    Name: name("rhp"),
    ServerTimingHeadersConfig: { ...NO_SERVER_TIMING },
    ...overrides,
  };
}

/** A CORS config with one origin, header and method, with `overrides` on top. */
export function cors(
  overrides: Partial<NonNullable<Config["CorsConfig"]>> = {},
): NonNullable<Config["CorsConfig"]> {
  return {
    AccessControlAllowOrigins: {
      Quantity: 1,
      Items: ["https://a.example.com"],
    },
    AccessControlAllowHeaders: { Quantity: 1, Items: ["x-a"] },
    AccessControlAllowMethods: { Quantity: 1, Items: ["GET"] },
    AccessControlAllowCredentials: false,
    OriginOverride: false,
    ...overrides,
  };
}

/**
 * Registers an afterAll that deletes each policy that the returned function
 * creates, and returns a function that creates one from `config(overrides)`,
 * or from `overrides` as they are when `exact` is set, and returns
 * CreateResponseHeadersPolicy's answer. `create.track(id)` deletes a policy
 * that a test created itself.
 */
export function policies() {
  const ids: string[] = [];
  afterAll(async () => {
    const errors: unknown[] = [];
    for (const Id of ids)
      await destroy(Id).catch((error) => errors.push(error));
    if (errors.length) throw new AggregateError(errors);
  });
  const create = async (
    overrides: Partial<Config> = {},
    { exact = false } = {},
  ) => {
    const answer = await cloudfront.createResponseHeadersPolicy({
      ResponseHeadersPolicyConfig: exact
        ? (overrides as Config)
        : config(overrides),
    });
    ids.push(answer.ResponseHeadersPolicy!.Id);
    return answer;
  };
  create.track = (Id: string) => ids.push(Id);
  return create;
}

/** Deletes a policy by its Id. Ignores one that doesn't exist. */
export async function destroy(Id: string) {
  try {
    const { ETag } = await raw.getResponseHeadersPolicy({ Id });
    await raw.deleteResponseHeadersPolicy({ Id, IfMatch: ETag });
  } catch (error) {
    const code = (error as { name?: string }).name;
    if (code !== "NoSuchResponseHeadersPolicy") throw error;
  }
}

/** The policy's config, as GetResponseHeadersPolicyConfig returns it. */
export async function readConfig(Id: string) {
  return (await cloudfront.getResponseHeadersPolicyConfig({ Id }))
    .ResponseHeadersPolicyConfig;
}

/** The error of a config without any of the five header configs. */
export const noHeaderConfig = {
  kind: "invalid input",
  code: "InvalidArgument",
  status: 400,
  message:
    "The parameter Response Headers Config  requires atleast one of CORS, Security Headers, Remove Headers, Server Timing Headers or Custom Headers.",
};
