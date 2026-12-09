import { randomBytes } from "node:crypto";
import { call, wasMade } from "../guard.ts";
import { accountId, secretsStore } from "../helpers.ts";

export * from "../helpers.ts";

// The account's store holds secrets that production systems use, such as
// those named `factory--prod--*`. The tests add secrets to it only with names
// from `secretName`, and the guard lets them change, duplicate or delete only
// secrets that the test file made.

// A name for a secret that a test makes. Every such name starts with `bp_`.
export function secretName(label: string): string {
  return `bp_${label}_${randomBytes(4).toString("hex")}`;
}

export type Secret = {
  id: string;
  store_id: string;
  name: string;
  comment: string | null;
  scopes: string[] | null;
  status: "pending" | "active" | "deleted";
  created: string;
  modified: string;
};

const SECRETS =
  "/accounts/{account_id}/secrets_store/stores/{store_id}/secrets";

const SECRET = `${SECRETS}/{secret_id}`;

// Creates the secrets of `body` with the client's `createSecrets`, which
// sends `body` as it is given, so a test can send a body that the client's
// types refuse. Returns the new secrets.
export async function createSecrets(store: string, body: unknown) {
  return secretsStore.createSecrets({
    account_id: accountId,
    store_id: store,
    body: body as never,
  }) as Promise<Secret[] | null>;
}

// Makes one secret, scoped to Workers unless `fields` says otherwise.
export async function makeSecret(
  store: string,
  name: string,
  fields: Record<string, unknown> = {},
): Promise<Secret> {
  const made = await createSecrets(store, [
    { name, value: "test-value", scopes: ["workers"], ...fields },
  ]);
  return made![0]!;
}

// Deletes a secret that a test made. A secret that is already gone is ignored.
export async function removeSecret(store: string, id: string): Promise<void> {
  await secretsStore
    .deleteSecret({ account_id: accountId, store_id: store, secret_id: id })
    .catch(() => {});
}

// Deletes every secret whose name starts with `prefix` that the test file
// made, such as secrets that a create expected to be refused made. Then
// fails when a secret with the prefix is left that the guard has no record of
// the file making, such as one from a create whose answer didn't arrive, for
// someone to look at.
export async function removeSecretsNamed(
  store: string,
  prefix: string,
): Promise<void> {
  const { result } = await secretsStore.listSecrets({
    account_id: accountId,
    store_id: store,
    search: prefix,
    per_page: 100,
  });
  const named = result.filter((secret) => secret.name?.startsWith(prefix));
  for (const secret of named) {
    if (wasMade(secret.id)) await removeSecret(store, secret.id);
  }
  const unknown = named.filter((secret) => !wasMade(secret.id));
  if (unknown.length > 0) {
    throw new Error(
      `left secrets that this file has no record of making: ${unknown.map((s) => `${s.name} (${s.id})`).join(", ")}`,
    );
  }
}

// A PATCH of a secret with any body, for keys and types that the client
// doesn't send, such as `name` or `comment: null`. Returns the whole answer.
export async function patchRaw(store: string, id: string, body: unknown) {
  return call<{ result: Secret; success: boolean }>(`PATCH ${SECRET}`, {
    path: { account_id: accountId, store_id: store, secret_id: id },
    body,
  });
}

export function getSecret(store: string, id: string) {
  return secretsStore.getSecret({
    account_id: accountId,
    store_id: store,
    secret_id: id,
  });
}

// Reads the secret until its status is `status`, and returns it. Fails after
// `timeout` milliseconds.
export async function waitForStatus(
  store: string,
  id: string,
  status: string,
  timeout = 60_000,
) {
  const end = Date.now() + timeout;
  for (;;) {
    const secret = await getSecret(store, id);
    if (secret.status === status) return secret;
    if (Date.now() > end) {
      throw new Error(
        `secret ${id} is still ${secret.status} after ${timeout}ms`,
      );
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
}
