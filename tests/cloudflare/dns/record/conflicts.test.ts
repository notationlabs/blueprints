import { afterAll, expect, test } from "vitest";
import { a, at, cleanUp, create, name, refusal } from "../helpers.ts";

afterAll(cleanUp);

test("a record with the type, name and content of another is refused, even with another TTL", async () => {
  const host = name("identical");
  const made = await a(host);
  const body = { type: "A", name: host, content: "192.0.2.1" };
  for (const again of [body, { ...body, ttl: 300 }])
    expect(await refusal(again)).toEqual([400, "81058", "already exists"]);
  await create({ type: "A", name: host, content: "192.0.2.2" });
  const records = await at(host);
  expect(records).toHaveLength(2);
  expect(records).toContainEqual(made);
});

test("MX, URI and SRV records of the same name and content coexist when their priorities differ", async () => {
  const target = "example.com";
  for (const [type, label, body] of [
    ["MX", "mx", (priority: number) => ({ content: target, priority })],
    [
      "URI",
      "uri",
      (priority: number) => ({ data: { weight: 1, target }, priority }),
    ],
    [
      "SRV",
      "_s._tcp",
      (priority: number) => ({
        data: { weight: 1, port: 1, target, priority },
      }),
    ],
  ] as const) {
    const record = (priority: number) => ({
      type,
      name: host,
      ...body(priority),
    });
    const host = name(label);
    await create(record(1) as never);
    expect(await refusal(record(1)), type).toEqual([
      400,
      "81058",
      "already exists",
    ]);
    await create(record(2) as never);
    const made = await at(host);
    expect(made.map(({ priority }) => priority).sort(), type).toEqual([1, 2]);
    expect(made[0]!.content).toBe(made[1]!.content);
  }
});

test("a CNAME record can't share its name with an A, AAAA or CNAME record", async () => {
  const cname = { type: "CNAME", content: "example.com" } as const;
  const address = name("address");
  await a(address);
  expect(await refusal({ ...cname, name: address })).toEqual([
    400,
    "81053",
    "already exists",
  ]);
  const alias = name("alias");
  await create({ ...cname, name: alias });
  expect(
    await refusal({ ...cname, name: alias, content: "example.net" }),
  ).toEqual([400, "81053", "already exists"]);
  for (const [type, content] of [
    ["A", "192.0.2.1"],
    ["AAAA", "2001:db8::1"],
  ])
    expect(await refusal({ type, name: alias, content })).toEqual([
      400,
      "81054",
      "already exists",
    ]);
  expect(await at(alias)).toHaveLength(1);
});

test("an NS record can share its name with an A record", async () => {
  const host = name("ns");
  await create({ type: "NS", name: host, content: "ns1.example.com" });
  await a(host);
  expect((await at(host)).map(({ type }) => type).sort()).toEqual(["A", "NS"]);
});
