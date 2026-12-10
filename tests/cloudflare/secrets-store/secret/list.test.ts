import { randomBytes } from "node:crypto";
import { test, expect, beforeAll, afterAll } from "vitest";
import { CloudflareInvalidInputError } from "../../../../blueprints/cloudflare/transport.ts";
import { call } from "../guard.ts";
import {
  accountId,
  expectError,
  failure,
  makeSecret,
  removeSecretsNamed,
  secretName,
  secretsStore,
  theStore,
  type Secret,
} from "./helpers";

// The secrets of this file are `<prefix>_c`, `<prefix>_a` and `<prefix>_b`,
// made in that order, so that the order they were made in isn't the order
// of their names. `<prefix>_b` has a comment with `token` in it.
// `<prefix>_a` has the scopes `workers` and `ai_gateway`, sent in that order,
// and the others only `workers`.
const prefix = secretName("list");
const token = `tok${randomBytes(6).toString("hex")}`;
let store: string;
const made: Secret[] = [];

beforeAll(async () => {
  store = await theStore();
  made.push(await makeSecret(store, `${prefix}_c`));
  made.push(
    await makeSecret(store, `${prefix}_a`, {
      scopes: ["workers", "ai_gateway"],
    }),
  );
  made.push(
    await makeSecret(store, `${prefix}_b`, { comment: `note ${token} here` }),
  );
});

afterAll(async () => {
  await removeSecretsNamed(store, prefix);
});

const list = (query: Record<string, unknown> = {}) =>
  secretsStore.listSecrets({
    account_id: accountId,
    store_id: store,
    ...query,
  } as never);

const namesOf = (answer: { result: Array<{ name?: string }> }) =>
  answer.result.map((secret) => secret.name);

test("search matches part of a name, ignoring case", async () => {
  // The prefix without `bp_`, which matches no secret from its start.
  const part = prefix.slice(3);
  const answer = await list({ search: part });
  expect(namesOf(answer).sort()).toEqual([
    `${prefix}_a`,
    `${prefix}_b`,
    `${prefix}_c`,
  ]);
  const upper = await list({ search: part.toUpperCase() });
  expect(namesOf(upper).sort()).toEqual(namesOf(answer).sort());
});

test("a search that matches no secret answers an empty list with total_count 0", async () => {
  const answer = await list({ search: `${prefix}_none` });
  expect(answer.result).toEqual([]);
  expect(answer.result_info.total_count).toBe(0);
});

test("scopes lists only the secrets that have the scope, and gives each secret only the scopes of the filter", async () => {
  const answer = await list({ search: prefix, scopes: ["ai_gateway"] });
  expect(namesOf(answer)).toEqual([`${prefix}_a`]);
  expect(answer.result[0]!.scopes).toEqual(["ai_gateway"]);
  const workers = await list({ search: prefix, scopes: ["workers"] });
  expect(namesOf(workers).sort()).toEqual([
    `${prefix}_a`,
    `${prefix}_b`,
    `${prefix}_c`,
  ]);
  for (const secret of workers.result)
    expect(secret.scopes).toEqual(["workers"]);
});

// Only `<prefix>_a` has `ai_gateway`, and all three have `workers`. The
// client sends a list of scopes as one comma-separated value, as the
// blueprint's `commaSeparated` says.
test("scopes with several scopes lists the secrets that have any of them", async () => {
  const all = [`${prefix}_a`, `${prefix}_b`, `${prefix}_c`];
  const answer = await list({
    search: prefix,
    scopes: ["ai_gateway", "workers"],
  });
  expect(namesOf(answer).sort()).toEqual(all);
});

// The transport repeats the parameter of a list that `commaSeparated` doesn't
// name, as `scopes=ai_gateway&scopes=workers`.
test("scopes sent as a repeated parameter filters by the first scope only", async () => {
  const send = (scopes: string[]) =>
    call<{ result: Array<{ name?: string }> }>(
      "GET /accounts/{account_id}/secrets_store/stores/{store_id}/secrets",
      {
        path: { account_id: accountId, store_id: store },
        query: { search: prefix, scopes },
      },
    );
  expect(namesOf(await send(["ai_gateway", "workers"]))).toEqual([
    `${prefix}_a`,
  ]);
  expect(namesOf(await send(["workers", "ai_gateway"])).sort()).toEqual([
    `${prefix}_a`,
    `${prefix}_b`,
    `${prefix}_c`,
  ]);
});

test("without scopes, the list gives each secret's scopes sorted", async () => {
  const answer = await list({ search: `${prefix}_a` });
  expect(namesOf(answer)).toEqual([`${prefix}_a`]);
  expect(answer.result[0]!.scopes).toEqual(["ai_gateway", "workers"]);
});

test("search matches the comment", async () => {
  const answer = await list({ search: token });
  expect(namesOf(answer)).toEqual([`${prefix}_b`]);
});

test("result_info has page, per_page, count and total_count, and per_page is 20 by default", async () => {
  const answer = await list({ search: prefix });
  expect(answer.result_info).toEqual({
    page: 1,
    per_page: 20,
    count: 3,
    total_count: 3,
  });
});

test("the default order is the order the secrets were made in, oldest first", async () => {
  const answer = await list({ search: prefix });
  expect(namesOf(answer)).toEqual([
    `${prefix}_c`,
    `${prefix}_a`,
    `${prefix}_b`,
  ]);
});

test("order=name sorts by name, ascending or descending by direction", async () => {
  expect(
    namesOf(await list({ search: prefix, order: "name", direction: "asc" })),
  ).toEqual([`${prefix}_a`, `${prefix}_b`, `${prefix}_c`]);
  expect(
    namesOf(await list({ search: prefix, order: "name", direction: "desc" })),
  ).toEqual([`${prefix}_c`, `${prefix}_b`, `${prefix}_a`]);
});

test("order=created&direction=desc gives the newest first", async () => {
  expect(
    namesOf(
      await list({ search: prefix, order: "created", direction: "desc" }),
    ),
  ).toEqual([`${prefix}_b`, `${prefix}_a`, `${prefix}_c`]);
});

test("an order that isn't a field is ignored", async () => {
  expect(namesOf(await list({ search: prefix, order: "bogus" }))).toEqual(
    namesOf(await list({ search: prefix })),
  );
});

test("a direction other than asc or desc is refused with 400 1001 invalid_direction_asc_or_desc", async () => {
  const error = await failure(list({ search: prefix, direction: "up" }));
  expectError(error, CloudflareInvalidInputError, {
    code: "1001",
    status: 400,
    message: "invalid_direction_asc_or_desc",
  });
});

test("per_page pages the results", async () => {
  const first = await list({ search: prefix, per_page: 2 });
  const second = await list({ search: prefix, per_page: 2, page: 2 });
  expect(first.result_info).toEqual({
    page: 1,
    per_page: 2,
    count: 2,
    total_count: 3,
  });
  expect(second.result_info).toEqual({
    page: 2,
    per_page: 2,
    count: 1,
    total_count: 3,
  });
  expect([...namesOf(first), ...namesOf(second)]).toEqual([
    `${prefix}_c`,
    `${prefix}_a`,
    `${prefix}_b`,
  ]);
});

test("per_page 100 is allowed, and per_page 0 or above 100 is refused with 400 1001 invalid_per_page_parameter", async () => {
  const hundred = await list({ search: prefix, per_page: 100 });
  expect(hundred.result_info.per_page).toBe(100);
  for (const per_page of [0, 101, 1000]) {
    const error = await failure(list({ search: prefix, per_page }));
    expectError(error, CloudflareInvalidInputError, {
      code: "1001",
      status: 400,
      message: "invalid_per_page_parameter",
    });
  }
});

test("page 0 is refused with 400 1001 invalid_page_parameter", async () => {
  const error = await failure(list({ search: prefix, page: 0 }));
  expectError(error, CloudflareInvalidInputError, {
    code: "1001",
    status: 400,
    message: "invalid_page_parameter",
  });
});

test("a page beyond the end answers an empty list with the total count", async () => {
  const answer = await list({ search: prefix, page: 2 });
  expect(answer).toEqual({
    result: [],
    result_info: { page: 2, per_page: 20, count: 0, total_count: 3 },
  });
});
