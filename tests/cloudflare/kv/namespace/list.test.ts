import { test, expect, beforeAll, afterAll } from "vitest";
import {
  call,
  CloudflareInvalidInputError,
} from "../../../../blueprints/cloudflare/transport.ts";
import type { ListNamespacesInput } from "../../../../blueprints/cloudflare/kv.ts";
import {
  accountId,
  expectError,
  failure,
  kv,
  made,
  makeNamespace,
  removeNamespaces,
} from "./helpers.ts";

afterAll(removeNamespaces);

const account = { account_id: accountId };

// More namespaces than the default page holds, made one after another, so
// that each was created after the one before it.
const created: { id: string; title: string }[] = [];

beforeAll(async () => {
  for (let i = 0; i < 21; i++) {
    created.push(await makeNamespace("list"));
  }
}, 120_000);

const createdIds = () => created.map((n) => n.id);

// The ids of `ids` that this file made, in the order they come in.
const mine = (ids: string[]) => ids.filter((id) => createdIds().includes(id));

// Every namespace of the account in one page. The account has other
// namespaces, which other tests may make and delete meanwhile.
async function all(input: Partial<ListNamespacesInput> = {}) {
  const list = await kv.listNamespaces({
    ...account,
    per_page: 1000,
    ...input,
  });
  expect(list.result_info.total_pages).toBe(1);
  return list.result;
}

test("the list answers result, an array of {id, title, supports_url_encoding} with jurisdiction only when the namespace has one, and result_info {count, page, per_page, total_count, total_pages}", async () => {
  const eu = await makeNamespace("list-eu", { jurisdiction: "eu" });

  type Answer = {
    success: boolean;
    errors: unknown[];
    messages: unknown[];
    result: Record<string, unknown>[];
    result_info: Record<string, number>;
  };
  const answer = await call<Answer>(
    "GET /accounts/{account_id}/storage/kv/namespaces",
    { path: account, query: { per_page: 1000 } },
  );
  expect(Object.keys(answer).sort()).toEqual([
    "errors",
    "messages",
    "result",
    "result_info",
    "success",
  ]);
  expect(answer.success).toBe(true);
  expect(Object.keys(answer.result_info).sort()).toEqual([
    "count",
    "page",
    "per_page",
    "total_count",
    "total_pages",
  ]);
  expect(answer.result_info).toEqual({
    count: answer.result.length,
    page: 1,
    per_page: 1000,
    total_count: answer.result.length,
    total_pages: 1,
  });

  expect(answer.result.find((n) => n.id === eu.id)).toEqual({
    id: eu.id,
    title: eu.title,
    supports_url_encoding: true,
    jurisdiction: "eu",
  });
  expect(answer.result.find((n) => n.id === created[0]!.id)).toEqual({
    id: created[0]!.id,
    title: created[0]!.title,
    supports_url_encoding: true,
  });

  // The method returns the same result and result_info.
  const list = await kv.listNamespaces({ ...account, per_page: 1000 });
  expect(Object.keys(list).sort()).toEqual(["result", "result_info"]);
  expect(list.result.find((n) => n.id === eu.id)).toEqual({
    id: eu.id,
    title: eu.title,
    supports_url_encoding: true,
    jurisdiction: "eu",
  });
});

test("without page and per_page the list answers page 1 of 20 namespaces", async () => {
  const list = await kv.listNamespaces(account);
  // This file made 21, so the account has more than 20.
  expect(list.result_info.total_count).toBeGreaterThan(20);
  expect(list.result).toHaveLength(20);
  expect(list.result_info).toMatchObject({ count: 20, page: 1, per_page: 20 });
});

test("without order and direction the list is sorted by id ascending, the same as order=id&direction=asc", async () => {
  // The order of the ids differs from the order of creation, so that the
  // two orders can be told apart.
  const byId = [...createdIds()].sort();
  expect(byId).not.toEqual(createdIds());

  const ids = (await all()).map((n) => n.id);
  expect(ids).toEqual([...ids].sort());
  expect(mine(ids)).toEqual(byId);

  expect(
    (await all({ order: "id", direction: "asc" })).map((n) => n.id),
  ).toEqual(ids);
  // direction alone keeps the order by id.
  expect(mine((await all({ direction: "desc" })).map((n) => n.id))).toEqual(
    [...byId].reverse(),
  );
});

test("order=created_at sorts the namespaces by the time they were created", async () => {
  expect(mine((await all({ order: "created_at" })).map((n) => n.id))).toEqual(
    createdIds(),
  );
  expect(
    mine(
      (await all({ order: "created_at", direction: "desc" })).map((n) => n.id),
    ),
  ).toEqual([...createdIds()].reverse());
});

test("paging with page and per_page walks every namespace once, and a page past the end answers result [] with 200", async () => {
  const per_page = 4;
  // Other tests may make or delete namespaces during the walk, which shifts
  // the pages. A walk counts only when the total stayed the same.
  for (let attempt = 1; ; attempt++) {
    const first = await kv.listNamespaces({ ...account, per_page, page: 1 });
    const { total_count, total_pages } = first.result_info;
    expect(total_pages).toBe(Math.ceil(total_count / per_page));
    const ids = first.result.map((n) => n.id);
    let stable = true;
    for (let page = 2; page <= total_pages; page++) {
      const next = await kv.listNamespaces({ ...account, per_page, page });
      if (next.result_info.total_count !== total_count) stable = false;
      expect(next.result_info).toMatchObject({ page, per_page });
      ids.push(...next.result.map((n) => n.id));
    }
    const past = await kv.listNamespaces({
      ...account,
      per_page,
      page: total_pages + 1,
    });
    if (past.result_info.total_count !== total_count) stable = false;
    if (!stable && attempt < 3) continue;

    expect(ids).toHaveLength(total_count);
    expect(new Set(ids).size).toBe(ids.length);
    expect(mine(ids)).toEqual([...createdIds()].sort());
    expect(past.result).toEqual([]);
    expect(past.result_info).toEqual({
      count: 0,
      page: total_pages + 1,
      per_page,
      total_count,
      total_pages,
    });
    break;
  }
});

test("per_page=0 is refused with 400 and code 10008 'per_page must be a positive integer'", async () => {
  expectError(
    await failure(kv.listNamespaces({ ...account, per_page: 0 })),
    CloudflareInvalidInputError,
    {
      kind: "invalid input",
      code: "10008",
      status: 400,
      message: "per_page must be a positive integer",
    },
  );
});

test("per_page=1001 is refused with 400 and code 10008 \"list namespaces: 'per_page argument must be no greater than 1000'\", and per_page=1000 is accepted", async () => {
  expectError(
    await failure(kv.listNamespaces({ ...account, per_page: 1001 })),
    CloudflareInvalidInputError,
    {
      kind: "invalid input",
      code: "10008",
      status: 400,
      message:
        "list namespaces: 'per_page argument must be no greater than 1000'",
    },
  );
  const list = await kv.listNamespaces({ ...account, per_page: 1000 });
  expect(list.result_info.per_page).toBe(1000);
});

test("page=0 is refused with 400 and code 10007 'please provide a positive page argument'", async () => {
  expectError(
    await failure(kv.listNamespaces({ ...account, page: 0 })),
    CloudflareInvalidInputError,
    {
      kind: "invalid input",
      code: "10007",
      status: 400,
      message: "please provide a positive page argument",
    },
  );
});

test("order=bad is refused with 400 and code 10043 'order must be one of {id, title, created_at}'", async () => {
  expectError(
    await failure(kv.listNamespaces({ ...account, order: "bad" } as never)),
    CloudflareInvalidInputError,
    {
      kind: "invalid input",
      code: "10043",
      status: 400,
      message: "order must be one of {id, title, created_at}",
    },
  );
});

test("direction=bad is refused with 400 and code 10044 'direction must be one of {asc, desc}'", async () => {
  expectError(
    await failure(kv.listNamespaces({ ...account, direction: "bad" } as never)),
    CloudflareInvalidInputError,
    {
      kind: "invalid input",
      code: "10044",
      status: 400,
      message: "direction must be one of {asc, desc}",
    },
  );
});

test("order=title sorts titles by a locale collation, not byte order: case-insensitive, accent-insensitive, punctuation skipped; direction=desc reverses it", async () => {
  // The titles differ only in their ends. Made in an order that is neither
  // sorted nor reversed.
  const base = (await makeNamespace("list-title")).title;
  const ends = ["c", "B", "_d", "a-c", "ab", "é"];
  const titled: Record<string, string> = {};
  for (const end of ends) {
    const ns = await kv.createNamespace({
      ...account,
      title: `${base}-${end}`,
    });
    made.push(ns.id);
    titled[ns.id] = end;
  }
  const endsIn = (list: { id: string }[]) =>
    list.filter((n) => n.id in titled).map((n) => titled[n.id]);

  // In byte order, B and _d would come before a-c, ab and c, and a-c before
  // ab. Here "a-c" sorts as "ac", "_d" as "d", "B" as "b" and "é" as "e".
  const ascending = ["ab", "a-c", "B", "c", "_d", "é"];
  expect([...ends].sort()).not.toEqual(ascending);
  expect(endsIn(await all({ order: "title" }))).toEqual(ascending);
  expect(endsIn(await all({ order: "title", direction: "asc" }))).toEqual(
    ascending,
  );
  expect(endsIn(await all({ order: "title", direction: "desc" }))).toEqual(
    [...ascending].reverse(),
  );
});
