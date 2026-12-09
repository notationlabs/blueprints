import { randomBytes } from "node:crypto";
import { expect, test } from "vitest";
import {
  CloudflareInvalidInputError,
  CloudflareNotFoundError,
} from "../../../../blueprints/cloudflare/transport.ts";
import { accountId, expectError, failure, kv, title } from "./helpers.ts";

const notFound = {
  kind: "not found",
  code: "10013",
  status: 404,
  message: "{context}namespace not found{end}",
};

const notUuid = {
  kind: "invalid input",
  code: "10011",
  status: 400,
  message:
    "could not parse UUID from request's namespace_id: 'invalid namespace format: {namespace_id}'",
};

test("GET, PUT and DELETE with a namespace_id that isn't hex are refused with 400 10011 naming the id", async () => {
  const item = { account_id: accountId, namespace_id: "nothex" };
  const message =
    "could not parse UUID from request's namespace_id: 'invalid namespace format: nothex'";

  const errors = [
    await failure(kv.getNamespace(item)),
    await failure(kv.updateNamespace({ ...item, title: title("id-nothex") })),
    await failure(kv.deleteNamespace(item)),
  ];
  for (const error of errors) {
    expectError(error, CloudflareInvalidInputError, notUuid);
    expect(error.message).toBe(message);
  }
});

test("GET, PUT and DELETE with a 32-hex namespace_id that doesn't exist are refused with 404 10013, GET's message naming the call", async () => {
  const item = {
    account_id: accountId,
    namespace_id: randomBytes(16).toString("hex"),
  };

  const get = await failure(kv.getNamespace(item));
  expectError(get, CloudflareNotFoundError, notFound);
  expect(get.message).toBe("get namespace: 'namespace not found'");

  const put = await failure(
    kv.updateNamespace({ ...item, title: title("id-missing") }),
  );
  expectError(put, CloudflareNotFoundError, notFound);
  expect(put.message).toBe("namespace not found");

  const del = await failure(kv.deleteNamespace(item));
  expectError(del, CloudflareNotFoundError, notFound);
  expect(del.message).toBe("namespace not found");
});
