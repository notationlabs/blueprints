import { test, expect, afterAll } from "vitest";
import { CloudflareAlreadyExistsError } from "../../../../blueprints/cloudflare/transport.ts";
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

const exists = {
  kind: "already exists",
  code: "10014",
  status: 400,
  message: "a namespace with this account ID and title already exists",
};

test("a second POST with the same title is refused with 400 10014 already exists, also with another jurisdiction, and creates nothing", async () => {
  const name = title("again");
  const first = await createNamespace({ title: name });

  for (const extra of [{}, { jurisdiction: "eu" as const }]) {
    expectError(
      await failure(
        kv.createNamespace({ account_id: accountId, title: name, ...extra }),
      ),
      CloudflareAlreadyExistsError,
      exists,
    );
  }

  expect(await listedWithTitle(name)).toEqual([first]);
});

test("after a namespace is deleted its title can be created again at once", async () => {
  const name = title("reuse");
  const first = await createNamespace({ title: name });
  await kv.deleteNamespace({ account_id: accountId, namespace_id: first.id });

  const second = await createNamespace({ title: name });
  expect(second.title).toBe(name);
  expect(second.id).not.toBe(first.id);
  expect(await listedWithTitle(name)).toEqual([second]);
});
