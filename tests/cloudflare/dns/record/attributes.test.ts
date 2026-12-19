import { afterAll, expect, test } from "vitest";
import { a, cleanUp, dns, name, refusal, zone_id } from "../helpers.ts";

afterAll(cleanUp);

const body = () => ({ type: "A", name: name("a"), content: "192.0.2.1" });

test("a comment has at most 100 graphic characters, and its time is returned only while it is set", async () => {
  const made = await a(name("comment"), { comment: "c".repeat(100) });
  expect(made.comment_modified_on).toBe(made.created_on);
  const cleared = await dns.updateRecord({
    zone_id,
    dns_record_id: made.id,
    comment: null,
  } as never);
  expect(cleared).not.toHaveProperty("comment_modified_on");
  expect(await refusal({ ...body(), comment: "c".repeat(101) })).toEqual([
    400,
    "9313",
    "invalid input",
  ]);
  expect(await refusal({ ...body(), comment: "a\nb" })).toEqual([
    400,
    "9311",
    "invalid input",
  ]);
});

test("tags, CNAME flattening, single address families and private routing are refused on a Free zone", async () => {
  const cname = { type: "CNAME", name: name("c"), content: "example.com" };
  for (const [sent, code, kind] of [
    [{ ...body(), tags: ["a:b"] }, "9300", "quota"],
    [{ ...cname, settings: { flatten_cname: true } }, "9226", "refused"],
    [
      { ...cname, proxied: true, settings: { ipv4_only: true } },
      "9227",
      "refused",
    ],
    [
      { ...cname, proxied: true, settings: { ipv6_only: true } },
      "9227",
      "refused",
    ],
    [{ ...body(), proxied: true, private_routing: true }, "9231", "refused"],
  ] as const)
    expect(await refusal(sent), code).toEqual([400, code, kind]);
});
