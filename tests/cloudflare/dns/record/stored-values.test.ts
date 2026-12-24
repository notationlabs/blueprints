import { afterAll, expect, test } from "vitest";
import {
  below,
  cleanUp,
  create,
  dns,
  failure,
  get,
  name,
  run,
  zone_id,
} from "../helpers.ts";

afterAll(cleanUp);

type Value = string | Record<string, unknown>;

const valueOf = (value: Value) =>
  typeof value === "string" ? { content: value } : { data: value };

const bodyOf = (type: string, value: Value) => ({
  type,
  name: name(type === "SRV" ? "_s._tcp" : "stored"),
  ...valueOf(value),
  ...(["MX", "URI"].includes(type) && { priority: 1 }),
});

/**
 * Creates a record for each row, and checks that a read returns `stored`. Then
 * sends back what the read returned, and checks that this changes no value.
 * All the reads are one list and all the updates one batch, because the
 * account's tests share its rate limit.
 */
async function expectStored(
  rows: readonly (readonly [type: string, sent: Value, stored: Value])[],
) {
  const made: { id: string; name: string }[] = [];
  for (const [type, sent] of rows) {
    const body = bodyOf(type, sent);
    const { id } = await create(body as never);
    made.push({ id, name: body.name });
  }
  const read = async () => {
    const records = new Map((await below(run)).map((r) => [r.id, r]));
    return made.map(({ id }) => {
      const { type, name, content, data, priority } = records.get(id)! as {
        [member: string]: unknown;
      };
      return { id, type, name, content, data, priority };
    });
  };
  const first = await read();
  rows.forEach(([type, sent, stored], i) =>
    expect(first[i], `${type} ${JSON.stringify(sent)}`).toMatchObject(
      valueOf(stored),
    ),
  );
  await dns.batchRecords({
    zone_id,
    puts: first.map(({ content, data, ...rest }) => ({
      ...rest,
      ...(data ? { data } : { content }),
    })),
  } as never);
  expect(await read()).toEqual(first);
}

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
const caa = (value: string) => ({ flags: 0, tag: "issue", value });
const uri = (target: string) => ({ weight: 1, target });
const srv = (target: string) => ({ priority: 1, weight: 2, port: 443, target });
const svcb = (value: string, target = ".") => ({ priority: 1, target, value });
const naptr = (replacement: string, regex = "") => ({
  order: 1,
  preference: 2,
  flags: "s",
  service: "sip+d2u",
  regex,
  replacement,
});

test("a TXT record that doesn't both start and end with a quote loses the white space around it and nothing else", async () => {
  await expectStored(
    [
      [" lead", "lead"],
      ["trail ", "trail"],
      ["\t both\n", "both"],
      ["a  b", "a  b"],
      ["tab\there", "tab\there"],
      ["a\nb", "a\nb"],
      ["ünï", "ünï"],
      ['a"b', 'a"b'],
      ["a\\b", "a\\b"],
      ["\\195", "\\195"],
      ["a;b", "a;b"],
      ['"a" b', '"a" b'],
      ['a "b"', 'a "b"'],
      ['"é" b', '"é" b'],
      ['"unterminated', '"unterminated'],
      ['"a" "b', '"a" "b'],
      ['x"', 'x"'],
      ['"', '"'],
      ['("a" "b")', '("a" "b")'],
      ["a".repeat(254) + "é", "a".repeat(254) + "é"],
    ].map(([sent, stored]) => ["TXT", sent!, stored!] as const),
  );
});

test("a TXT record that starts and ends with a quote is written anew as quoted strings, with one space between them, only the escapes that they need and at most 255 bytes in each", async () => {
  const e = "\\195\\169";
  await expectStored(
    [
      ['"a""b"', '"a" "b"'],
      ['"a"   "b"', '"a" "b"'],
      ['"a"\t"b"', '"a" "b"'],
      [' "a" ', '"a"'],
      ['" a "', '" a "'],
      ['"a" ""', '"a" ""'],
      ['"a\\;b"', '"a;b"'],
      ['"\\065"', '"A"'],
      ['"a\\"b"', '"a\\"b"'],
      ['"a\\\\b"', '"a\\\\b"'],
      ['"é"', `"${e}"`],
      [`"${e}"`, `"${e}"`],
      ['"a\tb"', '"a\\009b"'],
      [`"${"a".repeat(255)}"`, `"${"a".repeat(255)}"`],
      [`"${"a".repeat(300)}"`, `"${"a".repeat(255)}" "${"a".repeat(45)}"`],
      // é has two bytes, so the first string ends in the middle of one.
      [
        `"${"é".repeat(200)}"`,
        `"${e.repeat(127)}\\195" "\\169${e.repeat(72)}"`,
      ],
      // A word between quoted strings becomes a string.
      ['"a" b "c"', '"a" "b" "c"'],
      ['"a"b"c"', '"a" "b" "c"'],
      ['"a" b c "d"', '"a" "b" "c" "d"'],
      ['"a" é\\;\\065\\ b "c"', `"a" "${e};A b" "c"`],
      ['"a" b\\"', '"a" "b\\""'],
      [`"a" ${"b".repeat(256)} "c"`, `"a" "${"b".repeat(255)}" "b" "c"`],
      ['"a" (b "c"\n) "d"', '"a" "b" "c" "d"'],
      ['"a;(b" "c"', '"a;(b" "c"'],
      ['"a\nb"', '"a\\010b"'],
    ].map(([sent, stored]) => ["TXT", sent!, stored!] as const),
  );
});

test("a TXT record with quotes isn't identical to the one without them, and one with outer white space is", async () => {
  const body = { type: "TXT", name: name("twin") } as const;
  const { id } = await create({ ...body, content: "x" });
  expect((await create({ ...body, content: '"x"' })).id).not.toBe(id);
  expect(await failure(create({ ...body, content: " x " }))).toMatchObject({
    status: 400,
    code: "81058",
    matched: { kind: "already exists" },
  });
});

const hosts = [
  ["T.Example.com.", "t.example.com"],
  ["BÜCHER.Example.com", "xn--bcher-kva.example.com"],
  ["faß.example.com", "xn--fa-hia.example.com"],
  ["XN--bcher-kva.example.com", "xn--bcher-kva.example.com"],
  ["_a._B.example.com", "_a._b.example.com"],
] as const;

test("a host name in a CNAME, MX, NS, PTR or SRV record is stored in lower case and Punycode without a dot at its end", async () => {
  await expectStored([
    ...["CNAME", "MX", "NS", "PTR"].flatMap((type) =>
      hosts.map(([sent, stored]) => [type, sent, stored] as const),
    ),
    ...hosts.map(
      ([sent, stored]) => ["SRV", srv(sent), { target: stored }] as const,
    ),
    ["SRV", srv("."), { target: "." }],
  ]);
});

test("a host name in an HTTPS, SVCB or NAPTR record keeps its case and gets a dot at its end, and isn't turned into Punycode", async () => {
  const rows = [
    // Sent, stored in HTTPS and SVCB records, and stored in NAPTR records.
    ["T.Example.com", "T.Example.com."],
    ["T.Example.com.", "T.Example.com."],
    [
      "Bücher.Example.com",
      "B\\195\\188cher.Example.com.",
      "Bücher.Example.com.",
    ],
    ["xn--bcher-kva.example.com", "xn--bcher-kva.example.com."],
    [".", "."],
    ["", "."],
  ] as const;
  await expectStored(
    rows.flatMap(([sent, target, replacement = target]) => [
      ...["HTTPS", "SVCB"].map(
        (type) => [type, svcb('alpn="h2"', sent), { target }] as const,
      ),
      ["NAPTR", naptr(sent), { replacement }] as const,
    ]),
  );
});

test("an IPv6 address is stored in its short form, and an IPv4-mapped one with its last 32 bits as an IPv4 address", async () => {
  await expectStored(
    [
      ["2001:0db8:0:0:1:0:0:1", "2001:db8::1:0:0:1"],
      ["2001:db8:0:1:1:1:1:1", "2001:db8:0:1:1:1:1:1"],
      ["1:0:0:2:0:0:0:3", "1:0:0:2::3"],
      ["::FFFF:192.0.2.1", "::ffff:192.0.2.1"],
      ["::ffff:c000:201", "::ffff:192.0.2.1"],
      ["::1.2.3.4", "::102:304"],
      ["64:ff9b::192.0.2.33", "64:ff9b::c000:221"],
    ].map(([sent, stored]) => ["AAAA", sent!, stored!] as const),
  );
});

test("the value of a CAA record and the target of a URI record are read with their escapes and written anew, with their case and spaces", async () => {
  const rows = [
    ["Ca.Example; A=b", "Ca.Example; A=b"],
    [" a ", " a "],
    ['a"b', 'a\\"b'],
    ['a\\"b', 'a\\"b'],
    ["a\\b", "ab"],
    ["a\\\\b", "a\\\\b"],
    ["a\\065b", "aAb"],
    ["a\\009b", "a\\009b"],
    ["bücher", "b\\195\\188cher"],
    ["HTTPS://Example.com/A b", "HTTPS://Example.com/A b"],
  ] as const;
  await expectStored(
    rows.flatMap(([sent, stored]) => [
      ["CAA", caa(sent), { value: stored }] as const,
      ["URI", uri(sent), { target: stored }] as const,
    ]),
  );
});

test("the regex of a NAPTR record is stored as it is sent", async () => {
  await expectStored(
    ["!^\\+44(.*)$!sip:\\1@Example.com!", "a\\\\b", 'a\\"b', "é"].map(
      (regex) => ["NAPTR", naptr(".", regex), { regex }] as const,
    ),
  );
});

test("the value of an HTTPS or SVCB record is written anew, with quotes around each value and the parameters in the order sent", async () => {
  const rows = [
    ["alpn=h2,h3 port=8443", 'alpn="h2,h3" port="8443"'],
    ['port="8443" alpn="h2"', 'port="8443" alpn="h2"'],
    [' alpn="h2"   port="1" ', 'alpn="h2" port="1"'],
    ["no-default-alpn alpn=h2", 'no-default-alpn="" alpn="h2"'],
    ['mandatory="alpn" alpn="H2"', 'mandatory="alpn" alpn="H2"'],
    ['port="08443"', 'port="8443"'],
    [
      "ipv4hint=192.0.2.1,192.0.2.2 ipv6hint=2001:DB8:0:0:0:0:0:1",
      'ipv4hint="192.0.2.1,192.0.2.2" ipv6hint="2001:db8::1"',
    ],
    ["ech=AEX+DQBB", 'ech="AEX+DQBB"'],
    ['key65333="a b"', 'key65333="a\\ b"'],
    ['key65333="é"', 'key65333="\\195\\169"'],
    ['key65333="a\\009b"', 'key65333="a\\009b"'],
    ["", ""],
  ] as const;
  await expectStored(
    rows.flatMap(([sent, value]) =>
      ["HTTPS", "SVCB"].map((type) => [type, svcb(sent), { value }] as const),
    ),
  );
});

test("the numbers of a LOC record are rounded, and the altitude is read back with a floating-point error", async () => {
  const seconds = (sent: number, stored: number) =>
    [
      "LOC",
      { ...loc, lat_seconds: sent, long_seconds: sent },
      { lat_seconds: stored, long_seconds: stored },
    ] as const;
  const altitude = (sent: number, stored: number) =>
    ["LOC", { ...loc, altitude: sent }, { altitude: stored }] as const;
  const sizes = (sent: number, stored: number) =>
    [
      "LOC",
      { ...loc, size: sent, precision_horz: sent, precision_vert: sent },
      { size: stored, precision_horz: stored, precision_vert: stored },
    ] as const;
  await expectStored([
    seconds(12.3456, 12.346),
    seconds(12.001, 12.001),
    seconds(59.999, 59.999),
    seconds(1.0004, 1),
    // Three decimals, whose product with 1000 is below the whole number in
    // floating point.
    seconds(1.001, 1),
    seconds(1.005, 1.004),
    seconds(2.01, 2.009),
    altitude(-5.5, -5.5),
    altitude(1234.56, 1234.5599999999977),
    altitude(10.1, 10.10000000000582),
    altitude(10.126, 10.130000000004657),
    altitude(10.124, 10.119999999995343),
    sizes(0, 0),
    sizes(0.005, 0.01),
    sizes(0.055, 0.06),
    sizes(0.29, 0.2),
    sizes(1.9, 1),
    sizes(99, 90),
    sizes(2_500_000, 2_000_000),
  ]);
});

test("the certificate of a TLSA or SMIMEA record keeps its case", async () => {
  const certificate = "aB".repeat(32);
  await expectStored(
    ["TLSA", "SMIMEA"].map(
      (type) =>
        [
          type,
          { usage: 3, selector: 1, matching_type: 1, certificate },
          { certificate },
        ] as const,
    ),
  );
});

test("a PATCH and a PUT rewrite a value as a create does", async () => {
  for (const [type, before, sent, stored] of [
    ["TXT", "x", '"a""é"', '"a" "\\195\\169"'],
    ["TXT", "x", " y ", "y"],
    [
      "CNAME",
      "a.example.com",
      "BÜCHER.Example.com.",
      "xn--bcher-kva.example.com",
    ],
    ["AAAA", "::1", "::ffff:c000:201", "::ffff:192.0.2.1"],
    ["CAA", caa("x"), caa("a\\b"), caa("ab")],
    [
      "HTTPS",
      svcb(""),
      svcb("port=1", "A.example"),
      svcb('port="1"', "A.example."),
    ],
    ["LOC", loc, { ...loc, size: 1.9 }, { ...loc, size: 1 }],
  ] as const) {
    const body = bodyOf(type, before);
    const made = await create(body as never);
    const key = { zone_id, dns_record_id: made.id };
    for (const send of [
      () => dns.updateRecord({ ...key, ...valueOf(sent) } as never),
      () => dns.replaceRecord({ ...key, ...body, ...valueOf(sent) } as never),
    ]) {
      await send();
      expect(await get(made.id), type).toMatchObject(valueOf(stored));
      await dns.replaceRecord({ ...key, ...body } as never);
      expect(await get(made.id), type).toMatchObject(valueOf(before));
    }
  }
});

/** Sends each value in a create, a PATCH and a PUT, which all must fail. */
async function expectRefused(
  type: string,
  valid: Value,
  values: readonly Value[],
  code: string,
  message: string,
) {
  const body = bodyOf(type, valid);
  // A DS record is accepted only beside an NS record.
  if (type === "DS")
    await create({ type: "NS", name: body.name, content: "ns1.example.com" });
  const made = await create(body as never);
  const key = { zone_id, dns_record_id: made.id };
  for (const value of values) {
    const sent = valueOf(value);
    for (const [label, send] of Object.entries({
      create: () => create(bodyOf(type, value) as never),
      patch: () => dns.updateRecord({ ...key, ...sent } as never),
      put: () => dns.replaceRecord({ ...key, ...body, ...sent } as never),
    }))
      expect(
        await failure(send()),
        `${label} ${type} ${JSON.stringify(value)}`,
      ).toMatchObject({
        status: 400,
        code,
        message,
        matched: { kind: "invalid input" },
      });
  }
  expect(await get(made.id)).toEqual(made);
}

/** The data `valid` with each of `values` as its `member`. */
const withEach = (
  valid: Record<string, unknown>,
  member: string,
  values: readonly unknown[],
) => values.map((value) => ({ ...valid, [member]: value }));

test("a TXT record that starts and ends with a quote is refused when a quote stays open, all its strings are empty, a semicolon or a line break is outside the quotes, or a parenthesis has no other half", async () => {
  await expectRefused(
    "TXT",
    "x",
    [
      '""',
      '"" ""',
      '"\\"',
      '"a"b"',
      '"a" b"',
      '"a" "',
      '"a";"b"',
      '"a" ; "b"',
      '"a"\n"b"',
      '"a" ( "b"',
      '"a" ) "b"',
    ],
    "9007",
    "Content for TXT record is invalid.",
  );
});

test("a LOC record is refused when its seconds are rounded to 60", async () => {
  await expectRefused(
    "LOC",
    loc,
    ["lat_seconds", "long_seconds"].flatMap((member) =>
      withEach(loc, member, [59.9996]),
    ),
    "9007",
    "Content for LOC record is invalid.",
  );
});

test("an HTTPS or SVCB record is refused when its value has an unknown or upper case key, a bad number or an IPv4-mapped IPv6 address", async () => {
  for (const type of ["HTTPS", "SVCB"])
    await expectRefused(
      type,
      svcb('alpn="h2"'),
      ['nope="x"', 'ALPN="h2"', 'port="x"', 'ipv6hint="::ffff:192.0.2.1"'].map(
        (value) => svcb(value),
      ),
      "9012",
      `Value for ${type} record is invalid.`,
    );
});

test("a control character is refused in the value of a CAA, HTTPS or SVCB record and in the target of a URI record", async () => {
  for (const [type, valid, member, values] of [
    ["CAA", caa("a"), "value", ["a\tb", "a\nb"]],
    ["HTTPS", svcb('key65333="a"'), "value", ['key65333="a\tb"']],
    ["SVCB", svcb('key65333="a"'), "value", ['key65333="a\tb"']],
    ["URI", uri("a"), "target", ["a\tb", "a\nb"]],
  ] as const)
    await expectRefused(
      type,
      valid,
      withEach(valid, member, values),
      "9333",
      `Data field "${member}" contains non-printable characters. Use a zone file escape sequence (RFC 1035 section 5.1) instead.`,
    );
});

test("a certificate, digest or fingerprint is refused when it isn't pairs of hexadecimal digits, or Base64 with padding in a CERT record", async () => {
  const hex = "ab".repeat(32);
  const tls = { usage: 3, selector: 1, matching_type: 1, certificate: hex };
  for (const [type, valid, member] of [
    ["TLSA", tls, "certificate"],
    ["SMIMEA", tls, "certificate"],
    ["SSHFP", { algorithm: 4, type: 2, fingerprint: hex }, "fingerprint"],
    [
      "DS",
      { key_tag: 1, algorithm: 13, digest_type: 2, digest: hex },
      "digest",
    ],
  ] as const)
    await expectRefused(
      type,
      valid,
      withEach(valid, member, ["abc", "zz", `${hex.slice(2)} ab`]),
      "9215",
      `${type} ${member} is not a valid hexadecimal string of even length.`,
    );
  const cert = { type: 1, key_tag: 1, algorithm: 8, certificate: "AQIDBA==" };
  await expectRefused(
    "CERT",
    cert,
    withEach(cert, "certificate", ["AQIDBA", "AQ ID", "AQ_-"]),
    "9216",
    "CERT certificate is not a valid Base64 string with padding.",
  );
});
