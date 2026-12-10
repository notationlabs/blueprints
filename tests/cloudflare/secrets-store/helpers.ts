import { client, setAccountStore } from "./guard.ts";
import { accountId } from "../helpers.ts";

export { accountId, errorsOf, failure, ok, settle } from "../helpers.ts";
export { expectError } from "../../helpers.ts";
export { client, malformedId, missingId } from "./guard.ts";

// The Secrets Store client with the token of the environment,
// CLOUDFLARE_API_TOKEN. Like every client of the tests, it comes from
// `client` in guard.ts.
export const secretsStore = client();

// The account's store. Cloudflare allows one store per account, and the test
// account's store holds secrets that other systems use. The guard lets the
// tests add secrets to it, and refuses to change or delete it.
export async function theStore(): Promise<string> {
  const stores = await secretsStore.listStores({ account_id: accountId });
  const [store] = stores.result;
  if (!store || stores.result.length !== 1) {
    throw new Error(
      `expected the test account to have one Secrets Store, it has ${stores.result.length}`,
    );
  }
  setAccountStore(store.id);
  return store.id;
}
