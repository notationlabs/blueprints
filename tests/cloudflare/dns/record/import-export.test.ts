import { afterAll, expect, test } from "vitest";
import { call } from "../../../../blueprints/cloudflare/transport.ts";
import {
  a,
  at,
  below,
  cleanUp,
  create,
  dns,
  failure,
  name,
  zone_id,
  zoneName,
} from "../helpers.ts";

afterAll(cleanUp);

const importFile = (text: string, rest: object = {}) =>
  call(
    "POST /zones/{zone_id}/dns_records/import",
    { path: { zone_id }, part: { file: Buffer.from(text), ...rest } },
    {},
  );

test("an import adds the records of a zone file with their comments, skips identical ones and reports them", async () => {
  const base = name("import");
  await a(`known.${base}`);
  const answer = await importFile(
    [
      `known.${base}. 300 IN A 192.0.2.1`,
      `new.${base}. 300 IN A 192.0.2.2`,
      `text.${base}. 1 IN TXT "x" ; a note`,
    ].join("\n") + "\n",
    { proxied: "true" },
  );
  expect(answer).toMatchObject({
    success: true,
    result: {
      recs_added: 2,
      recs_added_by_type: { A: 1, TXT: 1 },
      total_records_parsed: 3,
    },
    messages: [{ code: 81058 }],
  });
  expect(await at(`new.${base}`)).toMatchObject([{ proxied: true, ttl: 1 }]);
  expect(await at(`text.${base}`)).toMatchObject([
    { content: '"x"', comment: "a note", proxied: false },
  ]);
  expect(await at(`known.${base}`)).toMatchObject([{ proxied: false }]);
  const again = await dns.importRecords({
    zone_id,
    file: Buffer.from(`plain.${base}. 300 IN A 192.0.2.3\n`),
  });
  expect(again).toMatchObject({ recs_added: 1 });
  expect(await at(`plain.${base}`)).toMatchObject([
    { proxied: false, ttl: 300 },
  ]);
});

test("an import without a file, or of a file with one bad line, is refused and adds nothing", async () => {
  const base = name("bad");
  expect(
    await failure(
      dns.importRecords({
        zone_id,
        file: Buffer.from(
          `good.${base}. 300 IN A 192.0.2.1\nbad.${base}. 300 IN A none\n`,
        ),
      }),
    ),
  ).toMatchObject({
    status: 400,
    code: "9209",
    matched: { kind: "invalid input", callMayHaveApplied: false },
  });
  expect(await below(base)).toEqual([]);
  expect(
    await failure(dns.importRecords({ zone_id, proxied: "false" } as never)),
  ).toMatchObject({ status: 400, code: "9225" });
});

test("an export gives a zone file of the matching records, with the SOA and NS records unless it leaves them out", async () => {
  const host = name("export");
  await a(host, { comment: "a note" });
  const write = async (rest: object = {}) => {
    const query = { zone_id, name: { exact: host }, ...rest };
    const { body } = await dns.exportRecords(query);
    return new TextDecoder().decode(body);
  };
  const whole = await write();
  expect(whole).toContain(`${zoneName}\t3600\tIN\tSOA\t`);
  expect(whole).toMatch(new RegExp(`${zoneName}\\.\\t86400\\tIN\\tNS\\t`));
  expect(whole).toContain(`${host}.\t1\tIN\tA\t192.0.2.1`);
  expect(whole).toContain("cf_tags=cf-proxied:false");
  for (const [type, content] of [
    ["AAAA", "2001:db8::1"],
    ["CNAME", "example.com"],
    ["TXT", "x"],
  ] as const) {
    const other = name("export");
    const proxied = type !== "TXT";
    await create({ type, name: other, content, proxied });
    const file = await write({
      name: { exact: other },
      include_generated_records: false,
    });
    const line = file.split("\n").find((l) => l.includes(`\tIN\t${type}\t`))!;
    expect(line.includes("cf_tags=cf-proxied:true"), type).toBe(proxied);
  }
  const own = await write({ include_generated_records: false });
  expect(own).not.toMatch(/\tIN\t(SOA|NS)\t/);
  expect(own).toContain(`${host}.\t1\tIN\tA\t192.0.2.1`);
  for (const type of ["NS", "SOA"])
    expect(
      (
        (await call(
          "GET /zones/{zone_id}/dns_records",
          { path: { zone_id }, query: { type, "name.exact": zoneName } },
          {},
        )) as { result: unknown[] }
      ).result,
    ).toEqual([]);
});
