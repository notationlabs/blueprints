import { afterAll, expect, test } from "vitest";
import { expectLeftOut } from "../../../helpers.ts";
import {
  accountId,
  accountResource,
  deleteTokens,
  kvReadPolicy,
  makeToken,
  tokens,
} from "./helpers.ts";

afterAll(deleteTokens);

test("the POST, the GET, the list, the PUT and the roll of a token, its DELETE, and the list of permission groups answer without the account_id, which is only inside the resource of a policy", async () => {
  const created = await makeToken("never-returned");
  const key = { account_id: accountId, token_id: created.id };
  const listed = await tokens.listAccountTokens({ account_id: accountId });
  expect(listed.result.length).toBeGreaterThan(0);
  const read = await tokens.getAccountToken(key);
  expect(JSON.stringify(read.policies)).toContain(accountResource);
  expectLeftOut(
    {
      createAccountToken: created,
      getAccountToken: read,
      listAccountTokens: listed,
      updateAccountToken: await tokens.updateAccountToken({
        ...key,
        name: `${created.name}-new`,
        policies: [kvReadPolicy()],
      }),
      rollAccountToken: await tokens.rollAccountToken(key),
      listPermissionGroups: await tokens.listPermissionGroups({
        account_id: accountId,
      }),
      deleteAccountToken: await tokens.deleteAccountToken(key),
    },
    { account_id: accountId },
  );
});
