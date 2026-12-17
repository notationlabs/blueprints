import { expect, onTestFinished, test } from "vitest";
import { call } from "../../../../blueprints/cloudflare/transport.ts";
import {
  account,
  artifacts,
  failure,
  invalid,
  missing,
  reserveNamespace,
  settle,
  uniqueName,
} from "../helpers.ts";

test.each([
  ["a", "Namespace name must contain at least 2 characters"],
  ["x".repeat(64), "Namespace name must contain at most 63 characters"],
  ["-ab", "Invalid namespace name"],
  [".ab", "Invalid namespace name"],
  ["ab-", "Invalid namespace name"],
  ["a b", "Invalid namespace name"],
  ["a/b", "Invalid namespace name"],
  ["aé", "Invalid namespace name"],
])("a create refuses the name %j", async (namespace, message) => {
  const request = artifacts.createNamespace({ ...account, namespace });
  // An unexpected success would leave a namespace.
  onTestFinished(async () => {
    const result = await settle(request);
    if (result.ok) {
      await artifacts.deleteNamespace({ ...account, namespace });
    }
  });
  await invalid(request, message);
});

test("a create accepts names of 2 and 63 characters, and a trailing dot or underscore", async () => {
  const random = uniqueName().slice(-8);
  let short: string;
  do {
    short = uniqueName().slice(-2);
  } while (
    (await settle(artifacts.getNamespace({ ...account, namespace: short }))).ok
  );
  for (const namespace of [
    short,
    `${random}.`,
    `${random}_`,
    random + "x".repeat(63 - random.length),
  ]) {
    const created = await artifacts.createNamespace({ ...account, namespace });
    // Only the create shows that the namespace is this test's. Another user
    // of the account could have taken a name of 2 characters.
    onTestFinished(async () => {
      await artifacts.deleteNamespace({ ...account, namespace });
    });
    expect(created.namespace).toBe(namespace);
  }
});

test("a create refuses a missing name, an unknown property and an unknown jurisdiction", async () => {
  await invalid(
    artifacts.createNamespace(account as never),
    "Invalid input: expected string, received undefined",
  );
  const at = reserveNamespace();
  for (const jurisdiction of ["EU", "xx", null]) {
    await invalid(
      artifacts.createNamespace({ ...at, jurisdiction } as never),
      'Invalid option: expected one of "unrestricted"|"us"|"eu"|"fedramp"',
    );
  }
  // The transport gives no error class without a blueprint entry.
  const unknown = await failure(
    call("POST /accounts/{account_id}/artifacts/namespaces", {
      path: account,
      body: { namespace: at.namespace, color: "blue" },
    }),
  );
  expect([unknown.status, unknown.code, unknown.message]).toEqual([
    400,
    "10100",
    'Unrecognized key: "color"',
  ]);
  const wrong = await failure(
    artifacts.createNamespace({ ...account, namespace: "a" }),
  );
  expect(wrong.body).toMatchObject({
    errors: [{ source: { pointer: "/namespace" } }],
  });
  await missing(artifacts.getNamespace(at), "Namespace not found");
});

test("a read and a delete refuse an invalid name in the path", async () => {
  const at = { ...account, namespace: "a" };
  for (const request of [
    () => artifacts.getNamespace(at),
    () => artifacts.deleteNamespace(at),
  ]) {
    await invalid(
      request(),
      "Namespace name must contain at least 2 characters",
    );
  }
});
