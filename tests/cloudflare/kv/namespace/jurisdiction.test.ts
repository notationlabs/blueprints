import { test, expect, afterAll } from "vitest";
import {
  CloudflareInvalidInputError,
  call,
} from "../../../../blueprints/cloudflare/transport.ts";
import {
  accountId,
  createNamespace,
  expectError,
  failure,
  kv,
  listedWithTitle,
  removeNamespaces,
  title,
} from "./helpers";

afterAll(removeNamespaces);

const create = (body: Record<string, unknown>) =>
  kv.createNamespace({ account_id: accountId, ...body } as never);

test.each<"eu" | "us" | "fedramp">(["eu", "us", "fedramp"])(
  "a POST with jurisdiction %s succeeds and the POST, GET and list return the jurisdiction",
  async (jurisdiction) => {
    const name = title(`j-${jurisdiction}`);
    const created = await createNamespace({ title: name, jurisdiction });
    expect(created).toEqual({
      id: expect.any(String),
      title: name,
      jurisdiction,
      supports_url_encoding: true,
    });

    const item = await kv.getNamespace({
      account_id: accountId,
      namespace_id: created.id,
    });
    expect(item).toEqual(created);
    expect(await listedWithTitle(name)).toEqual([created]);
  },
);

test("a POST with jurisdiction xx is refused with 400 10010 jurisdiction 'xx' is not supported.", async () => {
  const name = title("j-xx");
  expectError(
    await failure(create({ title: name, jurisdiction: "xx" })),
    CloudflareInvalidInputError,
    {
      kind: "invalid input",
      code: "10010",
      status: 400,
      message: "jurisdiction 'xx' is not supported.",
    },
  );
  expect(await listedWithTitle(name)).toEqual([]);
});

test("a POST with jurisdiction null is refused with 400 10010 could not parse Namespace from request body", async () => {
  const name = title("j-null");
  expectError(
    await failure(create({ title: name, jurisdiction: null })),
    CloudflareInvalidInputError,
    {
      kind: "invalid input",
      code: "10010",
      status: 400,
      message: "could not parse Namespace from request body",
    },
  );
  expect(await listedWithTitle(name)).toEqual([]);
});

// The client's updateNamespace sends only the title, so this PUT is made with
// `call`, which sends the body as given.
test("a PUT that sends a jurisdiction answers 200, renames the namespace and leaves its jurisdiction as it was", async () => {
  const none = await createNamespace({ title: title("put-none") });
  const us = await createNamespace({
    title: title("put-us"),
    jurisdiction: "us",
  });

  for (const before of [none, us]) {
    const renamed = `${before.title}-r`;
    const answer = await call(
      "PUT /accounts/{account_id}/storage/kv/namespaces/{namespace_id}",
      {
        path: { account_id: accountId, namespace_id: before.id },
        body: { title: renamed, jurisdiction: "eu" },
      },
    );
    expect(answer.success).toBe(true);
    const after = { ...before, title: renamed };
    expect(answer.result).toEqual(after);

    const item = await kv.getNamespace({
      account_id: accountId,
      namespace_id: before.id,
    });
    expect(item).toEqual(after);
  }
});
