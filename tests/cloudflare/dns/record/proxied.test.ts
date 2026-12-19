import { afterAll, expect, test } from "vitest";
import {
  a,
  cleanUp,
  create,
  dns,
  get,
  name,
  refusal,
  zone_id,
} from "../helpers.ts";

afterAll(cleanUp);

test("a proxied record has the TTL 1 whatever it sends, and keeps it when it stops being proxied", async () => {
  const made = await a(name("proxied"), { ttl: 300 });
  const key = { zone_id, dns_record_id: made.id };
  expect((await a(name("proxied"), { ttl: 300, proxied: true })).ttl).toBe(1);
  expect(await dns.updateRecord({ ...key, proxied: true })).toMatchObject({
    proxied: true,
    ttl: 1,
  });
  expect(await dns.updateRecord({ ...key, ttl: 600 })).toMatchObject({
    proxied: true,
    ttl: 1,
  });
  expect(await dns.updateRecord({ ...key, proxied: false })).toMatchObject({
    proxied: false,
    ttl: 1,
  });
  expect((await get(made.id)).ttl).toBe(1);
});

test("only A, AAAA and CNAME records with a public target can be proxied", async () => {
  for (const [type, content] of [
    ["A", "192.0.2.1"],
    ["AAAA", "2001:db8::1"],
    ["CNAME", "example.com"],
  ] as const)
    expect(
      await create({ type, name: name("yes"), content, proxied: true }),
    ).toMatchObject({ proxied: true, proxiable: true });
  const text = await create({ type: "TXT", name: name("no"), content: "x" });
  expect(text.proxiable).toBe(false);
  const no = { name: name("no"), proxied: true };
  expect(await refusal({ ...no, type: "TXT", content: "x" })).toEqual([
    400,
    "9004",
    "invalid input",
  ]);
  expect(await refusal({ ...no, type: "A", content: "10.0.0.1" })).toEqual([
    400,
    "9003",
    "invalid input",
  ]);
});
