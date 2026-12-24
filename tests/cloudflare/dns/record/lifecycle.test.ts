import { afterAll, expect, test } from "vitest";
import { call } from "../../../../blueprints/cloudflare/transport.ts";
import {
  a,
  at,
  cleanUp,
  dns,
  failure,
  get,
  name,
  zone_id,
} from "../helpers.ts";

afterAll(cleanUp);

test("a create returns the record with its defaults, and the GET and the list return it at once", async () => {
  const host = name("create");
  const made = await a(host);
  expect(made).toEqual({
    id: expect.stringMatching(/^[0-9a-f]{32}$/),
    type: "A",
    name: host,
    content: "192.0.2.1",
    ttl: 1,
    proxied: false,
    proxiable: true,
    comment: null,
    tags: [],
    settings: {},
    meta: {},
    created_on: expect.any(String),
    modified_on: made.created_on,
  });
  expect(await get(made.id)).toEqual(made);
  expect(await at(host)).toEqual([made]);
});

test("a PATCH keeps what it omits, changes the name and the content, and clears the comment with null or an empty string", async () => {
  const made = await a(name("patch"), { ttl: 300, comment: "one" });
  const patch = (body: object) =>
    dns.updateRecord({ zone_id, dns_record_id: made.id, ...body });
  expect(await patch({})).toEqual(made);
  const host = name("patched");
  expect(await patch({ name: host, content: "192.0.2.2" })).toEqual({
    ...made,
    name: host,
    content: "192.0.2.2",
    modified_on: expect.any(String),
  });
  expect((await patch({ comment: null })).comment).toBeNull();
  expect((await patch({ comment: "two" })).comment).toBe("two");
  expect((await patch({ comment: "" })).comment).toBeNull();
  expect(await get(made.id)).toMatchObject({ ttl: 300, comment: null });
});

test("a PUT returns what it omits to the defaults, and needs the type, the name and the content", async () => {
  const host = name("put");
  const made = await a(host, { ttl: 300, comment: "one" });
  const put = (body: object) =>
    dns.replaceRecord({ zone_id, dns_record_id: made.id, ...body } as never);
  expect(
    await put({ type: "A", name: host, content: "192.0.2.2" }),
  ).toMatchObject({
    id: made.id,
    content: "192.0.2.2",
    ttl: 1,
    comment: null,
    created_on: made.created_on,
  });
  const read = await get(made.id);
  expect(read).toMatchObject({ content: "192.0.2.2", ttl: 1, comment: null });
  expect(read).not.toHaveProperty("comment_modified_on");
  await put({ type: "A", name: host, content: "192.0.2.2", proxied: true });
  expect(
    await put({ type: "A", name: host, content: "192.0.2.2" }),
  ).toMatchObject({ proxied: false });
  const before = await get(made.id);
  for (const [body, code] of [
    [{ type: "A", content: "192.0.2.3" }, "9000"],
    [{ name: host, content: "192.0.2.3" }, "9002"],
    [{ type: "A", name: host }, "9005"],
  ] as const)
    expect(await failure(put(body)), code).toMatchObject({
      status: 400,
      code,
      matched: { kind: "invalid input" },
    });
  expect(await get(made.id)).toEqual(before);
});

test("a PATCH and a PUT can change the type, and the response says that this is deprecated", async () => {
  const host = name("type");
  const made = await a(host);
  const at = { zone_id, dns_record_id: made.id };
  const { call } =
    await import("../../../../blueprints/cloudflare/transport.ts");
  const path = "/zones/{zone_id}/dns_records/{dns_record_id}";
  // The message has no code.
  const deprecated = [
    {
      message: "DNS record type update is deprecated",
      documentation_url:
        "https://developers.cloudflare.com/fundamentals/api/reference/deprecations/#2026-01-23",
    },
  ];
  const patched = await call(
    `PATCH ${path}`,
    { path: at, body: { type: "AAAA", content: "2001:db8::1" } },
    {},
  );
  expect(patched).toMatchObject({
    result: { id: made.id, type: "AAAA", content: "2001:db8::1" },
  });
  expect(patched.messages).toEqual(deprecated);
  expect(await get(made.id)).toMatchObject({ type: "AAAA" });
  const put = await call(
    `PUT ${path}`,
    { path: at, body: { type: "TXT", name: host, content: "text" } },
    {},
  );
  expect(put).toMatchObject({
    result: { id: made.id, type: "TXT", content: "text" },
  });
  expect(put.messages).toEqual(deprecated);
  expect(await get(made.id)).toMatchObject({ type: "TXT", content: "text" });
});

test("a DELETE returns the id, and every later call on the id is refused", async () => {
  const host = name("delete");
  const { id } = await a(host);
  const key = { zone_id, dns_record_id: id };
  expect(await dns.deleteRecord(key)).toEqual({ id });
  for (const send of [
    () => get(id),
    () => dns.deleteRecord(key),
    () => dns.updateRecord({ ...key, ttl: 60 }),
    () =>
      dns.replaceRecord({
        ...key,
        type: "A",
        name: host,
        content: "192.0.2.1",
      }),
  ])
    expect(await failure(send())).toMatchObject({
      status: 404,
      code: "81044",
      matched: { kind: "not found" },
    });
  expect(await at(host)).toEqual([]);
});
