import { expect, test } from "vitest";
import { call } from "../../../../blueprints/cloudflare/transport.ts";
import {
  accountId,
  artifacts,
  invalid,
  missing,
  newRepository,
} from "../helpers.ts";

test("a create refuses a missing or invalid repository, an unknown scope and a lifetime outside 60 seconds to one year", async () => {
  const { at } = await newRepository();
  for (const input of [
    {},
    { repo: "-repo" },
    { repo: at.name, scope: "admin" },
  ]) {
    await invalid(
      artifacts.createToken({ ...at, ...input } as never),
      "repo required",
    );
  }
  for (const ttl of [59, 31_536_001, 60.5, "60"]) {
    await invalid(
      artifacts.createToken({ ...at, repo: at.name, ttl } as never),
      "ttl must be between 60 and 31536000 seconds",
      "10103",
    );
  }
  // Only the initial token of the repository exists.
  const { result } = await artifacts.listTokens({
    ...at,
    state: "all",
  });
  expect(result).toHaveLength(1);
});

test("a create ignores an unknown property", async () => {
  const { at } = await newRepository();
  const answer = await call(
    "POST /accounts/{account_id}/artifacts/namespaces/{namespace}/tokens",
    {
      path: { account_id: accountId, namespace: at.namespace },
      body: { repo: at.name, scope: "read", color: "blue" },
    },
  );
  expect(answer.result).toEqual({
    id: expect.any(String),
    plaintext: expect.any(String),
    scope: "read",
    expires_at: expect.any(String),
  });
});

test("a create and a list for a missing repository answer not found", async () => {
  const { at } = await newRepository();
  for (const request of [
    () => artifacts.createToken({ ...at, repo: "missing" }),
    () => artifacts.listTokens({ ...at, name: "missing" }),
  ]) {
    await missing(request(), "Repository not found");
  }
});

test("a list refuses an unknown state and a page or page size out of range", async () => {
  const { at } = await newRepository();
  await invalid(
    artifacts.listTokens({ ...at, state: "other" as never }),
    'Invalid option: expected one of "active"|"expired"|"revoked"|"all"',
  );
  await invalid(
    artifacts.listTokens({ ...at, page: 0 }),
    "Too small: expected number to be >=1",
  );
  await invalid(
    artifacts.listTokens({ ...at, per_page: 0 }),
    "Too small: expected number to be >=1",
  );
  await invalid(
    artifacts.listTokens({ ...at, per_page: 101 }),
    "Too big: expected number to be <=100",
  );
});

test("a delete refuses a malformed ID and does not find an unknown one", async () => {
  const { at } = await newRepository();
  await invalid(
    artifacts.deleteToken({ ...at, id: "other" }),
    "Invalid id: must be a token id.",
  );
  await missing(
    artifacts.deleteToken({ ...at, id: "z".repeat(16) }),
    "Token not found",
  );
});
