import { STS } from "@aws-sdk/client-sts";
import { accountKey, type Accounts, type Provider } from "../files/account.ts";

const TIMEOUT_MS = 10_000;

async function awsAccount() {
  if (!process.env.AWS_REGION) return;
  const { Account } = await new STS({
    region: process.env.AWS_REGION,
    maxAttempts: 2,
  }).getCallerIdentity({}, { abortSignal: AbortSignal.timeout(TIMEOUT_MS) });
  return Account;
}

// The tests name the account in each call, so this only checks that the token
// works. A batch whose token was refused says nothing about the provider.
async function cloudflareAccount() {
  const { CLOUDFLARE_ACCOUNT_ID: id, CLOUDFLARE_API_TOKEN: token } =
    process.env;
  if (!id || !token) return;
  // The token can belong to the account or to a user.
  for (const owner of [`accounts/${id}`, "user"]) {
    const response = await fetch(
      `https://api.cloudflare.com/client/v4/${owner}/tokens/verify`,
      {
        headers: { authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      },
    );
    if (!response.ok) continue;
    const { result } = (await response.json()) as {
      result?: { status?: string };
    };
    if (result?.status === "active") return id;
  }
}

/**
 * Asks the provider which account the credentials are of. Returns undefined
 * when it can't be reached or refuses the credentials.
 */
export async function confirmedAccount(provider: Provider) {
  try {
    return await (provider === "aws" ? awsAccount() : cloudflareAccount());
  } catch {
    return;
  }
}

/**
 * Identifies an account for its lock, which the runs of all regions and test
 * setups share. Returns undefined when the AWS account can't be confirmed.
 */
export async function lockedAccount(provider: Provider) {
  // The tests name the Cloudflare account in each call.
  const account =
    provider === "aws"
      ? await confirmedAccount(provider)
      : process.env.CLOUDFLARE_ACCOUNT_ID;
  return account && accountKey(provider, account);
}

/** Identifies the account of each provider. Throws for one it can't confirm. */
export async function lockedAccounts(providers: Iterable<Provider>) {
  const accounts: Accounts = {};
  for (const provider of new Set(providers)) {
    const key = await lockedAccount(provider);
    if (!key)
      throw new Error(
        `Can't confirm the ${provider} account. Check the credentials.`,
      );
    accounts[provider] = key;
  }
  return accounts;
}
