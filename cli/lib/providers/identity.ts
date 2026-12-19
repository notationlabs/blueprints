import { STS } from "@aws-sdk/client-sts";
import { type Provider, targetKey } from "../files/account.ts";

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
 * Asks the provider which account the credentials are of. Returns a key of the
 * account and region that is the same on every machine, or undefined when the
 * provider can't be reached or refuses the credentials.
 */
export async function sharedAccount(provider: Provider) {
  try {
    const account = await (provider === "aws"
      ? awsAccount()
      : cloudflareAccount());
    return account && targetKey(provider, [account]);
  } catch {
    return;
  }
}
