import { afterAll, expect, test } from "vitest";
import {
  account_id,
  address,
  cleanUp,
  domain,
  email,
  failure,
} from "../helpers.ts";

afterAll(cleanUp);

test("the list filters by address, user name, scope and reason, leaves out the note, and returns pages by cursor", async () => {
  const to = address("list");
  const user = `${to.split("@")[0]}@`;
  const value = domain("list");
  const all = await email.createSuppression({
    account_id,
    email: to,
    note: "left out",
  });
  const one = await email.createSuppression({
    account_id,
    email: to,
    scope: { type: "sending_domain", value },
  });
  const list = async (query: object) =>
    (await email.listSuppressions({ account_id, ...query })).result
      .map(({ id }) => id)
      .sort();
  const both = [all.id, one.id].sort();
  expect(await list({ email: to })).toEqual(both);
  expect(await list({ search: user })).toEqual(both);
  expect(await list({ email: to, reason: "manual" })).toEqual(both);
  expect(await list({ email: to, reason: "complaint" })).toEqual([]);
  expect(await list({ email: to, scope_type: "account" })).toEqual([all.id]);
  const scope = { scope_type: "sending_domain", scope_value: value };
  expect(await list(scope)).toEqual([one.id]);
  expect(await list({ email: address("nobody") })).toEqual([]);

  const seen = [];
  let cursor: string | null | undefined;
  let pages = 0;
  do {
    const page = await email.listSuppressions({
      account_id,
      email: to,
      per_page: 1,
      ...(cursor ? { cursor } : {}),
    });
    expect(page.result.length).toBeLessThanOrEqual(1);
    for (const entry of page.result) expect(entry).not.toHaveProperty("note");
    seen.push(...page.result.map(({ id }) => id));
    cursor = page.result_info.next_cursor;
  } while (cursor && ++pages < 10);
  expect(cursor).toBeNull();
  expect(seen.sort()).toEqual(both);
});

test("a scope_value without its scope_type, a page size over 1000 and an unknown cursor are refused", async () => {
  for (const [query, code] of [
    [{ scope_value: domain("listbad") }, "scope_value_requires_type"],
    [{ per_page: 1001 }, "too_big"],
    [{ cursor: "unknown" }, undefined],
  ] as const)
    expect(
      await failure(email.listSuppressions({ account_id, ...query } as never)),
    ).toMatchObject({ status: 400, code, matched: { kind: "invalid input" } });
});
