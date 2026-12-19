import { afterAll, expect, test } from "vitest";
import { cleanUp, create, get, name, refusal, zoneName } from "../helpers.ts";

afterAll(cleanUp);

const hex = "ab".repeat(32);
const loc = {
  lat_degrees: 51,
  lat_minutes: 30,
  lat_seconds: 12.5,
  lat_direction: "N",
  long_degrees: 0,
  long_minutes: 7,
  long_seconds: 39,
  long_direction: "W",
  altitude: 10,
  size: 1,
  precision_horz: 10,
  precision_vert: 10,
};
const tls = { usage: 3, selector: 1, matching_type: 1, certificate: hex };
const svcb = { priority: 1, target: ".", value: 'alpn="h3,h2"' };

test("each structured type takes data and returns it with the content built from it", async () => {
  for (const [type, data, content, stored = {}, rest = {}] of [
    [
      "CAA",
      { flags: 0, tag: "issue", value: "ca.example" },
      '0 issue "ca.example"',
    ],
    [
      "SRV",
      { priority: 1, weight: 2, port: 443, target: "T.example.com" },
      "2 443 t.example.com",
      { target: "t.example.com" },
    ],
    ["HTTPS", svcb, '1 . alpn="h3,h2"'],
    ["SVCB", svcb, '1 . alpn="h3,h2"'],
    ["LOC", loc, "51 30 12.500 N 0 7 39.000 W 10.00 1.00 10.00 10.00"],
    ["TLSA", tls, `3 1 1 ${hex}`],
    ["SMIMEA", tls, `3 1 1 ${hex}`],
    [
      "SSHFP",
      { algorithm: 4, type: 2, fingerprint: hex },
      `4 2 ${hex.toUpperCase()}`,
      { fingerprint: hex.toUpperCase() },
    ],
    [
      "URI",
      { weight: 1, target: "https://example.com/" },
      '1 "https://example.com/"',
      {},
      { priority: 1 },
    ],
    [
      "NAPTR",
      {
        order: 1,
        preference: 2,
        flags: "S",
        service: "SIP+D2U",
        regex: "",
        replacement: "_sip._udp.example.com",
      },
      '1 2 "S" "SIP+D2U" "" _sip._udp.example.com.',
      { replacement: "_sip._udp.example.com." },
    ],
    [
      "CERT",
      { type: 1, key_tag: 1, algorithm: 8, certificate: "AQID" },
      "PKIX 1 RSASHA256 AQID",
    ],
  ] as const) {
    const made = await create({
      type,
      name: name(type === "SRV" ? "_s._tcp" : "data"),
      data,
      ...rest,
    } as never);
    expect(made, type).toMatchObject({
      type,
      content,
      data: { ...data, ...stored },
      proxiable: false,
    });
    if (type === "SRV") expect(made.priority).toBe(1);
    expect(await get(made.id)).toEqual(made);
  }
});

test("an A record ignores data", async () => {
  const made = await create({
    type: "A",
    name: name("a"),
    content: "192.0.2.1",
    data: { flags: 1 },
  } as never);
  expect(made).not.toHaveProperty("data");
});

test("a structured type is refused without its data, and data wins over content", async () => {
  const body = { type: "CAA", name: name("caa") };
  const missing = [400, "9101", "invalid input"];
  expect(await refusal(body)).toEqual(missing);
  expect(await refusal({ ...body, content: '0 issue "a.example"' })).toEqual(
    missing,
  );
  const made = await create({
    ...body,
    content: '0 issue "a.example"',
    data: { flags: 0, tag: "other", value: "b.example" },
  } as never);
  expect(made.content).toBe('0 other "b.example"');
  for (const type of ["NOPE", undefined])
    expect(
      await refusal({ type, name: name("type"), content: "192.0.2.1" }),
    ).toEqual([400, "9002", "invalid input"]);
});

test("a DS record needs an NS record of its name, and a DNSKEY record has to be at the zone's apex", async () => {
  const host = name("ds");
  const ds = {
    type: "DS",
    name: host,
    data: { key_tag: 1, algorithm: 13, digest_type: 2, digest: hex },
  } as const;
  expect(await refusal(ds)).toEqual([400, "9210", "refused"]);
  await create({ type: "NS", name: host, content: "ns1.example.com" });
  expect(await create(ds as never)).toMatchObject({
    type: "DS",
    data: { ...ds.data, digest: hex.toUpperCase() },
  });
  expect(host.endsWith(zoneName)).toBe(true);
  expect(
    await refusal({
      type: "DNSKEY",
      name: name("key"),
      data: { flags: 257, protocol: 3, algorithm: 13, public_key: "AQID" },
    }),
  ).toEqual([400, "9222", "invalid input"]);
});
