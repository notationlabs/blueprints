import { Containers } from "../../../../blueprints/cloudflare/containers.ts";
import { guarded, wasMade } from "../guard.ts";
import { accountId } from "../helpers.ts";
import {
  makeSecret,
  removeSecret,
  secretName,
} from "../../secrets-store/secret/helpers.ts";
import { theStore } from "../../secrets-store/helpers.ts";

export * from "../helpers.ts";
export { TEST_REGISTRY } from "../guard.ts";

// The Containers client, whose calls the guard checks. The tests configure
// only ECR domains of the AWS account 000000000000, which no AWS account has,
// and only a domain that the account doesn't have; they delete only a domain
// that their file configured.
export const containers = guarded(new Containers());

/** A test ECR domain in `region`. */
export const ecrDomain = (region: string) =>
  `000000000000.dkr.ecr.${region}.amazonaws.com`;

/** An AWS access key ID from AWS's docs, which no AWS account has. */
export const accessKeyId = "AKIAIOSFODNN7EXAMPLE";

const secrets: { store: string; id: string }[] = [];

/**
 * Makes a secret with the `containers` scope in the account's store, which
 * `removeSecrets` deletes. Returns its store and name.
 */
export async function containersSecret(label: string) {
  const store = await theStore();
  const name = secretName(label);
  const secret = await makeSecret(store, name, { scopes: ["containers"] });
  secrets.push({ store, id: secret.id });
  return { store_id: store, secret_name: name, id: secret.id };
}

export async function removeSecrets(): Promise<void> {
  for (const { store, id } of secrets) await removeSecret(store, id);
  secrets.length = 0;
}

const configured = new Set<string>();

/** Records a domain that a POST of the file configured, for `removeRegistries`. */
export function recordRegistry(domain: string): void {
  if (!wasMade(domain)) throw new Error(`the guard has no record of ${domain}`);
  configured.add(domain);
}

/** Deletes the registries that the file configured, if they're still there. */
export async function removeRegistries(): Promise<void> {
  for (const domain of configured) {
    await containers
      .deleteImageRegistry({ account_id: accountId, domain })
      .catch((error: { status?: number }) => {
        if (error.status !== 404) throw error;
      });
  }
  configured.clear();
}

/** The registries of the account, with only the domains that the tests use. */
export async function listed(domain: string) {
  const all = await containers.listImageRegistries({ account_id: accountId });
  return all.filter((registry) => registry.domain === domain);
}
