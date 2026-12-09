import { test, expect, afterAll } from "vitest";
import {
  accountId,
  createNamespace,
  kv,
  listedWithTitle,
  removeNamespaces,
  title,
} from "./helpers";

afterAll(removeNamespaces);

test("a POST returns id, title and supports_url_encoding true, without jurisdiction, and GET and the list read it at once", async () => {
  const name = title("cr");
  const created = await createNamespace({ title: name });
  expect(created).toEqual({
    id: expect.stringMatching(/^[0-9a-f]{32}$/),
    title: name,
    supports_url_encoding: true,
  });
  expect(created).not.toHaveProperty("jurisdiction");

  // The reads run straight after the POST.
  const item = await kv.getNamespace({
    account_id: accountId,
    namespace_id: created.id,
  });
  const listed = await listedWithTitle(name);
  expect(item).toEqual(created);
  expect(listed).toEqual([created]);
});

test("a POST with an unknown body property ignores it", async () => {
  const name = title("extra");
  const created = await createNamespace({ title: name, color: "blue" });
  expect(created).toEqual({
    id: expect.any(String),
    title: name,
    supports_url_encoding: true,
  });
  const item = await kv.getNamespace({
    account_id: accountId,
    namespace_id: created.id,
  });
  expect(item).toEqual(created);
});
