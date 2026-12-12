import { afterAll, expect, test } from "vitest";
import { expectLeftOut } from "../../../helpers.ts";
import { accountId, kv, makeNamespace, removeNamespaces } from "./helpers.ts";

afterAll(removeNamespaces);

test("the POST, the GET, the list and the PUT of a namespace answer without the account_id", async () => {
  const created = await makeNamespace("never-returned");
  const key = { account_id: accountId, namespace_id: created.id };
  const listed = await kv.listNamespaces({ account_id: accountId });
  expect(listed.result.length).toBeGreaterThan(0);
  expectLeftOut(
    {
      createNamespace: created,
      getNamespace: await kv.getNamespace(key),
      listNamespaces: listed,
      updateNamespace: await kv.updateNamespace({
        ...key,
        title: `${created.title}-new`,
      }),
    },
    { account_id: accountId },
  );
});
