import { afterAll, expect, test } from "vitest";
import {
  create,
  deleteTokens,
  hour,
  invalid,
  kvListStatus,
  kvReadPolicy,
  listAll,
  makeToken,
  pollUntil,
  raw,
  read,
  refusal,
  refusedPut,
  time,
  tokenName,
  update,
} from "./helpers.ts";

afterAll(deleteTokens);

test("request_ip is returned as sent, with host bits, upper case and empty lists kept, and no list added", async () => {
  for (const request_ip of [
    { in: ["10.1.2.3/8", "2001:DB8::/32"], not_in: ["198.51.100.0/24"] },
    { in: ["192.0.2.0/24"] },
    { not_in: ["192.0.2.0/24"] },
    { in: [], not_in: [] },
  ]) {
    const token = await makeToken("ip", { condition: { request_ip } });
    expect(token.condition).toEqual({ request_ip });
    expect((await read(token.id)).condition).toEqual({ request_ip });
  }
});

test("a condition of {} is none, a PUT's condition replaces the whole one, and {} and null remove it", async () => {
  expect(await makeToken("none", { condition: {} })).not.toHaveProperty(
    "condition",
  );
  const request_ip = { in: ["10.0.0.0/8"], not_in: ["10.1.0.0/16"] };
  const { id } = await makeToken("replace", { condition: { request_ip } });
  const put = async (condition: unknown) => {
    const updated = await raw(update, { condition }, id);
    expect(await read(id)).toEqual(updated);
    return updated;
  };
  expect((await put({ request_ip: { in: [] } })).condition).toEqual({
    request_ip: { in: [] },
  });
  expect(await put({})).not.toHaveProperty("condition");
  await put({ request_ip });
  expect(await put(null)).not.toHaveProperty("condition");
});

test("the POST and the PUT accept a prefix of 8 bits in in and not_in, for IPv4 and IPv6", async () => {
  const { id } = await makeToken("eight");
  for (const list of ["in", "not_in"]) {
    for (const range of ["10.0.0.0/8", "2000::/8"]) {
      const condition = { request_ip: { [list]: [range] } };
      const made = await makeToken("eight", { condition });
      expect(made.condition).toEqual(condition);
      await raw(update, { condition }, id);
      expect((await read(id)).condition).toEqual(condition);
    }
  }
});

test("the POST and the PUT refuse an entry that isn't a range with a prefix of 8 bits or more, naming the first one in the list, and a request_ip without in or not_in, with 400, code 1001, and change nothing", async () => {
  const { id } = await makeToken("bad");
  const stored = await read(id);
  const count = (await listAll()).length;
  for (const [request_ip, message] of [
    ...(["in", "not_in"] as const).flatMap((list) =>
      [
        ["192.0.2.1", "x"],
        ["10.0.0.0/7", "2000::/7"],
        ["2000::/7", "10.0.0.0/7"],
        ["0.0.0.0/0"],
        ["::/0"],
      ].map(
        (ranges) =>
          [{ [list]: ranges }, `invalid CIDR: "${ranges[0]}"`] as const,
      ),
    ),
    [{}, 'invalid "request_ip" expression found in condition'],
  ] as [object, string][]) {
    const body = { condition: { request_ip } };
    expect(
      await refusal(
        raw(create, {
          name: tokenName("bad"),
          expires_on: time(hour),
          policies: [kvReadPolicy()],
          ...body,
        }),
      ),
    ).toEqual(invalid(message));
    expect(await refusedPut(id, body)).toEqual(invalid(message));
  }
  expect(await listAll()).toHaveLength(count);
  expect(await read(id)).toEqual(stored);
});

test("a value is refused from an address outside in or inside not_in, and empty lists don't restrict it", async () => {
  const value = async (request_ip: { in?: string[]; not_in?: string[] }) =>
    (await makeToken("use", { condition: { request_ip } })).value;
  // Together, the ranges have every public address.
  const all = Array.from({ length: 256 }, (_, i) => `${i}.0.0.0/8`);
  const v6 = ["2000::/8", "2a00::/8", "2600::/8", "2400::/8", "2800::/8"];
  const outside = await value({ in: ["192.0.2.0/24"] });
  const inside = await value({ not_in: [...all, ...v6] });
  for (const open of [
    await value({ in: [], not_in: [] }),
    await value({ in: [] }),
    await value({ not_in: [] }),
  ]) {
    await pollUntil(async () => (await kvListStatus(open)) === 200);
  }
  // Both are older than the open ones, which Cloudflare accepts by now.
  expect(await kvListStatus(outside)).toBe(401);
  expect(await kvListStatus(inside)).toBe(401);
});

test("request_ip can be sent as request.ip, which is returned as request_ip and restricts the token", async () => {
  const ranges = { in: ["192.0.2.0/24"] };
  const dotted = { "request.ip": ranges };
  const condition = { request_ip: ranges };
  const made = await makeToken("dotted", { condition: dotted as never });
  expect(made.condition).toEqual(condition);
  const open = await makeToken("dotted");
  await pollUntil(async () => (await kvListStatus(open.value)) === 200);
  expect(await kvListStatus(made.value)).toBe(401);
  await raw(update, { condition: dotted }, open.id);
  expect((await read(open.id)).condition).toEqual(condition);
  await pollUntil(async () => (await kvListStatus(open.value)) === 401);
});
