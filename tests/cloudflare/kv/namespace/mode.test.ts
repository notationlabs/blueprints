import { test, expect, afterAll } from "vitest";
import {
  CloudflareInvalidInputError,
  CloudflarePermissionError,
} from "../../../../blueprints/cloudflare/transport.ts";
import {
  accountId,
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

// The test account isn't allowed Instant namespaces, so this records the
// account's refusal, not what an allowed account gets.
test("a POST with mode instant is refused on this account with 403 10062 not allowed to create Instant namespaces", async () => {
  const name = title("instant");
  expectError(
    await failure(create({ title: name, mode: "instant" })),
    CloudflarePermissionError,
    {
      kind: "permission",
      code: "10062",
      status: 403,
      message: "this account is not allowed to create Instant namespaces",
    },
  );
  expect(await listedWithTitle(name)).toEqual([]);
});

test.each([["classic"], ["bogus"], ["Instant"], [""], [null], [5]])(
  'a POST with mode %j is refused with 400 10010 unsupported mode; only "instant" can be requested',
  async (mode) => {
    const name = title("mode");
    expectError(
      await failure(create({ title: name, mode })),
      CloudflareInvalidInputError,
      {
        kind: "invalid input",
        code: "10010",
        status: 400,
        message: 'unsupported mode; only "instant" can be requested',
      },
    );
    expect(await listedWithTitle(name)).toEqual([]);
  },
);
