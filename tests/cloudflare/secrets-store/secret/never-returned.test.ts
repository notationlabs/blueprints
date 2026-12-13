import { afterAll, beforeAll, expect, test } from "vitest";
import { expectLeftOut } from "../../../helpers.ts";
import {
  accountId,
  makeSecret,
  removeSecret,
  secretName,
  secretsStore,
  theStore,
} from "./helpers";

let store: string;
const ids: string[] = [];

beforeAll(async () => {
  store = await theStore();
});
afterAll(async () => {
  for (const id of ids) await removeSecret(store, id);
});

test("the POST, the GET, the list, the PATCH, the duplicate and both DELETEs of a secret answer without the account_id and the value", async () => {
  const value = "bp-never-returned-value";
  const created = await makeSecret(store, secretName("never-returned"), {
    value,
  });
  ids.push(created.id);
  const at = { account_id: accountId, store_id: store };
  const key = { ...at, secret_id: created.id };
  const duplicate = await secretsStore.duplicateSecret({
    ...key,
    name: secretName("never-returned-copy"),
    scopes: ["workers"],
  });
  ids.push(duplicate.id);
  const listed = await secretsStore.listSecrets(at);
  expect(JSON.stringify(listed)).toContain(created.id);
  expectLeftOut(
    {
      createSecrets: created,
      getSecret: await secretsStore.getSecret(key),
      listSecrets: listed,
      updateSecret: await secretsStore.updateSecret({ ...key, value }),
      duplicateSecret: duplicate,
      deleteSecret: await secretsStore.deleteSecret(key),
      deleteSecrets: await secretsStore.deleteSecrets({
        ...at,
        ids: [duplicate.id],
      }),
    },
    { account_id: accountId, value },
  );
});
