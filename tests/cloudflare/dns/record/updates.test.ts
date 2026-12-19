import { afterAll, expect, test } from "vitest";
import {
  a,
  cleanUp,
  create,
  dns,
  failure,
  get,
  name,
  zone_id,
} from "../helpers.ts";

afterAll(cleanUp);

test("a PATCH and a PUT refuse the values that a create refuses, and change nothing", async () => {
  const made = await a(name("update"));
  const whole = { type: "A", name: made.name, content: made.content };
  const key = { zone_id, dns_record_id: made.id };
  for (const [change, code] of [
    [{ ttl: 5 }, "9021"],
    [{ proxied: true, content: "10.0.0.1" }, "9003"],
    [{ comment: "c".repeat(101) }, "9313"],
    [{ comment: "a\nb" }, "9311"],
    [{ tags: ["a:b"] }, "9300"],
    [{ content: "x" }, "9005"],
    [{ name: "a b" }, "9000"],
    [{ type: "NOPE" }, "9002"],
    [{ proxied: true, private_routing: true }, "9231"],
    [{ proxied: true, settings: { ipv4_only: true } }, "9227"],
  ] as const)
    for (const send of [
      () => dns.updateRecord({ ...key, ...change } as never),
      () => dns.replaceRecord({ ...key, ...whole, ...change } as never),
    ])
      expect(await failure(send()), code).toMatchObject({
        status: 400,
        code,
        matched: { kind: expect.any(String) },
      });
  expect(await get(made.id)).toEqual(made);
});

test("an update that would make a record identical to another, or a CNAME beside an A record, is refused", async () => {
  const host = name("clash");
  await a(host);
  const other = await a(host, { content: "192.0.2.2" });
  const key = { zone_id, dns_record_id: other.id };
  for (const send of [
    () => dns.updateRecord({ ...key, content: "192.0.2.1" }),
    () =>
      dns.replaceRecord({
        ...key,
        type: "A",
        name: host,
        content: "192.0.2.1",
      }),
  ])
    expect(await failure(send())).toMatchObject({
      code: "81058",
      matched: { kind: "already exists" },
    });
  expect(
    await failure(
      dns.updateRecord({ ...key, type: "CNAME", content: "example.com" }),
    ),
  ).toMatchObject({ code: "81053", matched: { kind: "already exists" } });
  expect(await get(other.id)).toEqual(other);
});

test("a PATCH keeps the members of data that it omits and ignores content in a structured type, and a PUT needs them all", async () => {
  const host = name("caa");
  const made = await create({
    type: "CAA",
    name: host,
    data: { flags: 0, tag: "issue", value: "a.example" },
  });
  const key = { zone_id, dns_record_id: made.id };
  const changed = await dns.updateRecord({
    ...key,
    data: { value: "b.example" },
  });
  expect(changed).toMatchObject({
    content: '0 issue "b.example"',
    data: { flags: 0, tag: "issue", value: "b.example" },
  });
  expect(
    await dns.updateRecord({ ...key, content: '0 issue "c.example"' }),
  ).toEqual(changed);
  expect(
    await failure(
      dns.replaceRecord({
        ...key,
        type: "CAA",
        name: host,
        data: { value: "d.example" },
      }),
    ),
  ).toMatchObject({ status: 400, code: "9101" });
});

test("a PATCH with an empty content is ignored", async () => {
  const made = await create({ type: "TXT", name: name("txt"), content: "x" });
  expect(
    await dns.updateRecord({ zone_id, dns_record_id: made.id, content: "" }),
  ).toEqual(made);
});
