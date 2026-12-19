import { createHash } from "node:crypto";

export type Provider = "aws" | "cloudflare";

/** The provider that a test file calls. The other tests call none. */
export function providerOf(testPath: string): Provider | undefined {
  return /^tests\/(aws|cloudflare)\//.exec(testPath)?.[1] as
    Provider | undefined;
}

/**
 * The variables, besides the credentials, that decide what the tests run
 * against and which of them run. AWS tests also use the Cloudflare zone.
 */
export const TARGET_VARIABLES = [
  "AWS_CLOUDFRONT_TEST_ACCOUNT_QUOTAS",
  "AWS_CLOUDFRONT_TEST_ZERO_ANYCAST_QUOTA",
  "AWS_REQUEST_ANYCAST_QUOTA_FOR_ACCOUNT",
  "CLOUDFLARE_ACCOUNT_ID",
  "CLOUDFLARE_TEST_GITHUB_REPO",
  "CLOUDFLARE_TEST_OTHER_ZONE_ID",
  "CLOUDFLARE_TEST_OTHER_ZONE_NAME",
  "CLOUDFLARE_TEST_ZONE_ID",
  "CLOUDFLARE_TEST_ZONE_NAME",
  "LIFECYCLE_POLL_MINUTES",
];

/** The credentials without which some tests are skipped. */
export const OPTIONAL_CREDENTIALS = [
  "CLOUDFLARE_DISPOSABLE_BUILD_TOKEN",
  "CLOUDFLARE_USER_API_TOKEN",
  "CLOUDFLARE_USER_TOKENS_API_TOKEN",
];

/**
 * Hashes an account with the variables that its tests depend on. Only whether
 * an optional credential is set counts, not its value.
 */
export function targetKey(provider: Provider | undefined, account: string[]) {
  const { env } = process;
  return createHash("sha256")
    .update(
      JSON.stringify([
        provider ?? null,
        account,
        provider === "aws" ? (env.AWS_REGION ?? null) : null,
        TARGET_VARIABLES.map((name) => env[name] || null),
        OPTIONAL_CREDENTIALS.map((name) => !!env[name]),
      ]),
    )
    .digest("hex");
}

/**
 * Identifies the account and region that a test file runs against, without
 * calling the provider. An AWS profile can be of different accounts on two
 * machines, so the key has a meaning on this machine only.
 */
export function localAccount(testPath: string) {
  const provider = providerOf(testPath);
  const { AWS_PROFILE, AWS_ACCESS_KEY_ID } = process.env;
  return targetKey(
    provider,
    provider === "aws" ? [AWS_PROFILE || AWS_ACCESS_KEY_ID || "default"] : [],
  );
}
