import { afterAll, expect, test } from "vitest";
import {
  a,
  at,
  cleanUp,
  create,
  dns,
  failure,
  name,
  zone_id,
} from "../helpers.ts";

afterAll(cleanUp);

const names = async (query: object) =>
  (await dns.listRecords({ zone_id, ...query })).result
    .map((r) => r.name)
    .sort();

test("the list filters by name, type, content, proxied and comment, with all or any of them", async () => {
  const base = name("filter");
  const plain = `plain.${base}`;
  const proxied = `proxied.${base}`;
  const text = `text.${base}`;
  await a(plain);
  await a(proxied, { proxied: true, content: "192.0.2.2" });
  await create({ type: "TXT", name: text, content: "hello", comment: "note" });
  const here = { contains: base };
  const all = [plain, proxied, text].sort();
  expect(await names({ name: here })).toEqual(all);
  expect(await names({ name: { endswith: base } })).toEqual(all);
  expect(await names({ name: { startswith: plain } })).toEqual([plain]);
  expect(await names({ name: { exact: text.toUpperCase() } })).toEqual([text]);
  expect(await names({ name: here, type: "TXT" })).toEqual([text]);
  expect(await names({ name: here, proxied: true })).toEqual([proxied]);
  expect(await names({ name: here, content: { exact: "192.0.2.2" } })).toEqual([
    proxied,
  ]);
  expect(await names({ name: here, comment: { present: "true" } })).toEqual([
    text,
  ]);
  expect(await names({ name: here, comment: { absent: "true" } })).toEqual(
    [plain, proxied].sort(),
  );
  const two = { name: { exact: plain }, content: { exact: "192.0.2.2" } };
  expect(await names(two)).toEqual([]);
  const any = await names({ ...two, match: "any", per_page: 1000 });
  expect(any).toEqual(expect.arrayContaining([plain, proxied]));
  expect(
    await failure(dns.listRecords({ zone_id, type: "NOPE" } as never)),
  ).toMatchObject({ status: 400, code: "9002" });
});

test("offset pages count every record, and a page past the end is empty", async () => {
  const base = name("offset");
  for (const label of ["a", "b", "c"]) await a(`${label}.${base}`);
  const page = (n: number) =>
    dns.listRecords({
      zone_id,
      name: { endswith: base },
      order: "name",
      direction: "desc",
      per_page: 2,
      page: n,
    });
  const first = await page(1);
  expect(first.result.map((r) => r.name)).toEqual([`c.${base}`, `b.${base}`]);
  expect(first.result_info).toEqual({
    page: 1,
    per_page: 2,
    count: 2,
    total_count: 3,
    total_pages: 2,
  });
  expect((await page(2)).result.map((r) => r.name)).toEqual([`a.${base}`]);
  expect((await page(9)).result).toEqual([]);
  expect(
    await failure(dns.listRecords({ zone_id, per_page: 0 })),
  ).toMatchObject({ status: 400, code: "9205" });
});

test("cursor pages give every record once, and a cursor with a page, other filters or an unknown value is refused", async () => {
  const base = name("cursor");
  for (const label of ["a", "b", "c"]) await a(`${label}.${base}`);
  const query = { zone_id, name: { endswith: base }, per_page: 2 };
  const first = await dns.listRecords({ ...query, cursor: "" });
  expect(Object.keys(first.result_info).sort()).toEqual([
    "count",
    "cursor",
    "per_page",
  ]);
  const cursor = first.result_info.cursor!;
  const last = await dns.listRecords({ ...query, cursor });
  expect(last.result_info.cursor ?? "").toBe("");
  expect([...first.result, ...last.result].map((r) => r.name).sort()).toEqual([
    `a.${base}`,
    `b.${base}`,
    `c.${base}`,
  ]);
  for (const [rest, code] of [
    [{ cursor: "", page: 1 }, "9241"],
    [{ cursor, type: "A" }, "9240"],
    [{ cursor: "unknown" }, "9238"],
  ] as const)
    expect(
      await failure(dns.listRecords({ ...query, ...rest } as never)),
    ).toMatchObject({ status: 400, code, matched: { kind: "invalid input" } });
});

test("a record below an NS record is listed as shadowed by it", async () => {
  const zone = name("ns");
  const ns = await create({
    type: "NS",
    name: zone,
    content: "ns1.example.com",
  });
  const hidden = await a(`hidden.${zone}`);
  expect((await at(hidden.name!))[0]!.meta).toEqual({});
  const shadowed = {
    zone_id,
    include_shadow_metadata: true,
    shadowed_by_name: zone,
  };
  const { result } = await dns.listRecords(shadowed);
  expect(result.map(({ id, meta }) => ({ id, meta }))).toEqual([
    { id: hidden.id, meta: { shadowed_by: [ns.id] } },
  ]);
  const { result: by } = await dns.listRecords({
    zone_id,
    include_shadow_metadata: true,
    shadowing_name: hidden.name,
  });
  expect(by.map(({ id, meta }) => ({ id, meta }))).toEqual([
    { id: ns.id, meta: { shadowed_records_count: 1 } },
  ]);
  expect(
    await failure(
      dns.listRecords({ ...shadowed, include_shadow_metadata: false }),
    ),
  ).toMatchObject({ status: 400, code: "9236" });
});

test("the usage counts the zone's records against its quota", async () => {
  await a(name("usage"));
  const { record_quota } = await dns.getRecordUsage({ zone_id });
  expect(record_quota).toBe(1000);
  // Other test files add and delete records, so the two counts can differ for
  // a moment.
  await expect
    .poll(
      async () => {
        const [{ record_usage }, { result_info }] = await Promise.all([
          dns.getRecordUsage({ zone_id }),
          dns.listRecords({ zone_id, per_page: 1 }),
        ]);
        return record_usage - result_info.total_count!;
      },
      { timeout: 60_000, interval: 1_000 },
    )
    .toBe(0);
});
