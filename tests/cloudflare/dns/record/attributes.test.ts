import { afterAll, expect, test } from "vitest";
import { a, cleanUp, dns, get, name, refusal, zone_id } from "../helpers.ts";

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

test("a comment loses the white space around it, and an empty or blank one is stored as null", async () => {
  for (const [sent, stored] of [
    [" x y\n", "x y"],
    ["", null],
    [" \t\n", null],
  ] as const) {
    const made = await a(name("blank"), { comment: sent });
    expect((await get(made.id)).comment, "create").toBe(stored);
    const key = { zone_id, dns_record_id: made.id };
    const whole = {
      type: "A",
      name: made.name!,
      content: "192.0.2.1",
    } as const;
    for (const send of [
      () => dns.updateRecord({ ...key, comment: sent }),
      () => dns.replaceRecord({ ...key, ...whole, comment: sent }),
    ]) {
      await dns.updateRecord({ ...key, comment: "before" });
      await send();
      const read = await get(made.id);
      expect(read.comment).toBe(stored);
      if (stored === null)
        expect(read).not.toHaveProperty("comment_modified_on");
    }
  }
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
