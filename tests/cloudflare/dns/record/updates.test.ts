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

test("a PATCH of a CAA record keeps the members of data that it omits and ignores content, and a PUT needs them all", async () => {
  const host = name("caa");
  const data = { flags: 128, tag: "iodef", value: "mailto:a@example.com" };
  const made = await create({ type: "CAA", name: host, data });
  const key = { zone_id, dns_record_id: made.id };
  for (const change of [
    { value: "mailto:b@example.com" },
    { tag: "issue" },
    { flags: 0 },
  ]) {
    Object.assign(data, change);
    await dns.updateRecord({ ...key, data: change });
    expect((await get(made.id)).data).toEqual(data);
  }
  const before = await get(made.id);
  await dns.updateRecord({ ...key, content: '0 issue "c.example"' });
  expect(await get(made.id)).toEqual(before);
  for (const member of ["flags", "tag", "value"]) {
    const rest: Record<string, unknown> = { ...data };
    delete rest[member];
    const error = await failure(
      dns.replaceRecord({ ...key, type: "CAA", name: host, data: rest }),
    );
    expect(error, member).toMatchObject({ status: 400, code: "9101" });
    expect(error.message).toContain(member);
  }
  expect(await get(made.id)).toEqual(before);
});

test("a PATCH of a TXT record with an empty content is ignored", async () => {
  const made = await create({ type: "TXT", name: name("txt"), content: "x" });
  await dns.updateRecord({ zone_id, dns_record_id: made.id, content: "" });
  expect(await get(made.id)).toEqual(made);
});

test("a PATCH and a PUT refuse an invalid content of AAAA, MX and TXT records, and a PUT refuses an empty one of CNAME and TXT records", async () => {
  for (const [type, valid, invalid, code] of [
    ["AAAA", "::1", "x", "9006"],
    ["MX", "mail.example.com", "192.0.2.1", "9009"],
    ["TXT", "x", "a".repeat(4081), "9015"],
    ["TXT", "x", "", "9007"],
    ["CNAME", "a.example.com", "", "9007"],
  ] as const) {
    const body = { type, name: name("content"), content: valid, priority: 1 };
    const made = await create(body as never);
    const key = { zone_id, dns_record_id: made.id };
    const sends = [
      () => dns.replaceRecord({ ...key, ...body, content: invalid } as never),
      // A PATCH ignores an empty content.
      ...(invalid
        ? [() => dns.updateRecord({ ...key, content: invalid } as never)]
        : []),
    ];
    for (const send of sends)
      expect(await failure(send()), type).toMatchObject({
        status: 400,
        code,
        matched: { kind: "invalid input" },
      });
    expect(await get(made.id)).toEqual(made);
  }
});
