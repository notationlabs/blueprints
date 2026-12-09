import { afterAll, expect, test } from "vitest";
import {
  accountId,
  accountResource,
  deleteTokens,
  kvReadGroup,
  makeToken,
  tokens,
} from "./helpers.ts";

afterAll(deleteTokens);

const timestamp = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;

test("a created token is returned with its value by the POST, and read at once by GET item and GET list without the value", async () => {
  const created = await makeToken("cr");

  expect(created).toEqual({
    id: expect.stringMatching(/^[0-9a-f]{32}$/),
    name: created.name,
    status: "active",
    issued_on: expect.stringMatching(timestamp),
    modified_on: created.issued_on,
    last_used_on: null,
    value: expect.stringMatching(/^cfat_.{48}$/),
    policies: [
      {
        id: expect.stringMatching(/^[0-9a-f]{32}$/),
        effect: "allow",
        resources: { [accountResource]: "*" },
        permission_groups: [
          { id: kvReadGroup, name: "Workers KV Storage Read" },
        ],
      },
    ],
    token_prefix: "cfat",
    token_suffix: created.value.slice(-4),
    creator_email_at_creation: expect.any(String),
  });

  const { value: _value, ...stored } = created;
  const read = await tokens.getAccountToken({
    account_id: accountId,
    token_id: created.id,
  });
  expect(read).toEqual(stored);

  const listed: unknown[] = [];
  for (let page = 1; ; page++) {
    const { result, result_info } = await tokens.listAccountTokens({
      account_id: accountId,
      page,
      per_page: 50,
    });
    listed.push(...result);
    if (page >= result_info.total_pages) break;
  }
  expect(listed).toContainEqual(stored);
});
