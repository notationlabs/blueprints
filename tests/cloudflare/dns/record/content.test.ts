import { afterAll, expect, test } from "vitest";
import { a, at, cleanUp, create, name, refusal } from "../helpers.ts";

afterAll(cleanUp);

test("the content of A, AAAA, CNAME, MX, PTR and TXT records is checked and normalised", async () => {
  for (const [type, sent, stored] of [
    ["AAAA", "2001:DB8:0:0:0:0:0:1", "2001:db8::1"],
    ["CNAME", "Target.Example.com.", "target.example.com"],
    ["PTR", "Host.Example.com", "host.example.com"],
  ] as const)
    expect(
      (await create({ type, name: name("content"), content: sent })).content,
    ).toBe(stored);
  const mail = await create({
    type: "MX",
    name: name("mx"),
    content: "Mail.Example.com",
    priority: 10,
  });
  expect(mail.content).toBe("mail.example.com");
  expect(
    (await create({ type: "CNAME", name: name("c"), content: "example.com" }))
      .settings,
  ).toEqual({ flatten_cname: false });
  for (const content of ["1.2.3", undefined])
    expect(await refusal({ type: "A", name: name("bad"), content })).toEqual([
      400,
      "9005",
      "invalid input",
    ]);
  const self = name("self");
  expect(await refusal({ type: "CNAME", name: self, content: self })).toEqual([
    400,
    "9039",
    "invalid input",
  ]);
});

test("a record without content is refused with the error of its type", async () => {
  for (const [type, code] of [
    ["A", "9005"],
    ["AAAA", "9006"],
    ["CNAME", "9007"],
    ["MX", "9009"],
    ["NS", "9007"],
    ["OPENPGPKEY", "9007"],
    ["PTR", "9007"],
    ["TXT", "9007"],
  ])
    expect(
      await refusal({ type, name: name("none"), priority: 1 }),
      type,
    ).toEqual([400, code, "invalid input"]);
});

test("a TXT record keeps its quotes as sent, and is refused when empty or over 4080 characters", async () => {
  for (const content of [
    "plain",
    '"quoted"',
    "a".repeat(300),
    "a".repeat(4080),
  ])
    expect(
      (await create({ type: "TXT", name: name("txt"), content })).content,
    ).toBe(content);
  const body = { type: "TXT", name: name("txt") };
  expect(await refusal({ ...body, content: "" })).toEqual([
    400,
    "9007",
    "invalid input",
  ]);
  expect(await refusal({ ...body, content: "a".repeat(4081) })).toEqual([
    400,
    "9015",
    "invalid input",
  ]);
});

test("MX and URI records need a priority, and an A record ignores it", async () => {
  const host = name("mx");
  const mx = { type: "MX", name: host, content: "mail.example.com" } as const;
  expect(await refusal(mx)).toEqual([400, "9100", "invalid input"]);
  const uri = {
    type: "URI",
    name: name("uri"),
    data: { weight: 1, target: "https://example.com/" },
  };
  expect(await refusal(uri)).toEqual([400, "9100", "invalid input"]);
  await create({ ...mx, priority: 10 });
  await create({ ...mx, priority: 20 });
  expect((await at(host)).map(({ priority }) => priority).sort()).toEqual([
    10, 20,
  ]);
  expect(await a(name("a"), { priority: 5 } as never)).not.toHaveProperty(
    "priority",
  );
});
