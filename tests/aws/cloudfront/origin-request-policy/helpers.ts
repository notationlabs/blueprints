import { afterAll } from "vitest";
import {
  CloudFront,
  type CreateOriginRequestPolicyInput,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { credentials, name, region, sdk } from "../helpers.ts";

// The lanes share the account's CloudFront rate, and the tests' bursts of
// refused requests can pass it. The client's options can't set the SDK's
// retries, which the SDK reads from the environment.
process.env.AWS_MAX_ATTEMPTS ??= "10";

export const cloudfront = new CloudFront({ region, credentials });

/** A policy's config, as CreateOriginRequestPolicy takes it. */
export type OriginRequestPolicyConfig =
  CreateOriginRequestPolicyInput["OriginRequestPolicyConfig"];

/** The ETag that CloudFront gives each new policy. */
export const FIRST_ETAG = "E23ZP02F085DFQ";

/** The ID of the managed origin request policy AllViewer. */
export const ALL_VIEWER = "216adef6-5c7f-47e4-b989-5492eafa07d3";

/** A UUID that is no policy's Id. */
export const MISSING_ID = "00000000-0000-0000-0000-000000000000";

/** Settings that send none of the viewer's headers, cookies or query strings. */
export const NOTHING = {
  HeadersConfig: { HeaderBehavior: "none" },
  CookiesConfig: { CookieBehavior: "none" },
  QueryStringsConfig: { QueryStringBehavior: "none" },
} as const;

/** `Quantity` and `Items` of a list of names. */
export function names(items: string[]) {
  return { Quantity: items.length, Items: items };
}

/** `count` distinct names of `length` characters, each starting with `prefix`. */
export function namesOf(count: number, length: number, prefix: string) {
  return Array.from({ length: count }, (_, i) =>
    `${prefix}${i}${"x".repeat(length)}`.slice(0, length),
  );
}

/** A config with a new name and NOTHING, with `overrides` on top. */
export function config(
  overrides: Partial<OriginRequestPolicyConfig> = {},
): OriginRequestPolicyConfig {
  return { Name: name("orp"), ...NOTHING, ...overrides };
}

/**
 * Registers an afterAll that deletes each policy that the returned function
 * creates, and returns a function that creates one from `config(overrides)`,
 * or from `overrides` as they are when `exact` is set, and returns
 * CreateOriginRequestPolicy's answer. `create.track(id)` deletes a policy that
 * a test created itself.
 */
export function policies() {
  const ids: string[] = [];
  afterAll(async () => {
    for (const Id of ids) await destroy(Id);
  });
  const create = async (
    overrides: Partial<OriginRequestPolicyConfig> = {},
    { exact = false } = {},
  ) => {
    const answer = await cloudfront.createOriginRequestPolicy({
      OriginRequestPolicyConfig: exact
        ? (overrides as OriginRequestPolicyConfig)
        : config(overrides),
    });
    ids.push(answer.OriginRequestPolicy!.Id);
    return answer;
  };
  create.track = (Id: string) => ids.push(Id);
  return create;
}

/** Deletes a policy by its Id. Ignores one that doesn't exist. */
export async function destroy(Id: string) {
  try {
    const { ETag } = await sdk.getOriginRequestPolicy({ Id });
    await sdk.deleteOriginRequestPolicy({ Id, IfMatch: ETag });
  } catch (error) {
    const code = (error as { name?: string }).name;
    if (code !== "NoSuchOriginRequestPolicy") throw error;
  }
}

/**
 * Creates a policy with the SDK, for a request that must be refused, and
 * deletes it if CloudFront accepted it after all, so that a failing test
 * leaves nothing behind. Returns the call's promise.
 */
export function createRefused(
  input: Partial<OriginRequestPolicyConfig>,
): Promise<unknown> {
  return cloudfront
    .createOriginRequestPolicy({
      OriginRequestPolicyConfig: input as OriginRequestPolicyConfig,
    })
    .then(async (answer) => {
      await destroy(answer.OriginRequestPolicy!.Id);
      return answer;
    });
}

export { failure, withoutMetadata } from "../distribution/helpers.ts";
