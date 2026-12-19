import { createHash } from "node:crypto";

export type Provider = "aws" | "cloudflare";

/** The key of the account of each provider, from {@link accountKey}. */
export type Accounts = Partial<Record<Provider, string>>;

/** The provider that a test file calls. The other tests call none. */
export function providerOf(testPath: string): Provider | undefined {
  return /^tests\/(aws|cloudflare)\//.exec(testPath)?.[1] as
    Provider | undefined;
}

/**
 * The providers that the source of a test or its helpers calls directly. Some
 * tests use both, such as those of a CloudFront alias, which needs DNS records.
 */
export function providersCalled(source: string): Provider[] {
  return [
    ...(/@aws-sdk\/|\bAWS_(REGION|PROFILE)\b/.test(source)
      ? (["aws"] as const)
      : []),
    ...(/\bCLOUDFLARE_[A-Z]/.test(source) ? (["cloudflare"] as const) : []),
  ];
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

const targets = () => [
  process.env.AWS_REGION || null,
  TARGET_VARIABLES.map((name) => process.env[name] || null),
  // Their values are secrets, and only decide whether tests are skipped.
  OPTIONAL_CREDENTIALS.map((name) => !!process.env[name]),
];

const sha256 = (value: unknown) =>
  createHash("sha256").update(JSON.stringify(value)).digest("hex");

/**
 * Hashes what a test file runs against: the account of each provider that it
 * uses, the region and the test setup. The key is the same on every machine.
 */
export const targetKey = (accounts: [Provider, string][]) =>
  sha256([
    accounts.toSorted(),
    accounts.some(([provider]) => provider === "aws")
      ? targets()
      : targets().slice(1),
  ]);

/**
 * Identifies the accounts, region and test setup of this process without calling
 * a provider. An AWS profile can be of different accounts on two machines, so
 * the key has a meaning on this machine only.
 */
export function localAccount() {
  const { AWS_PROFILE, AWS_ACCESS_KEY_ID } = process.env;
  return sha256([AWS_PROFILE || AWS_ACCESS_KEY_ID || null, targets()]);
}

/** Hashes an account, whatever the region and the test setup. */
export const accountKey = (provider: Provider, account: string) =>
  sha256(["lock", provider, account]);
