import { afterAll, expect, test } from "vitest";
import {
  cleanUp,
  domain,
  email,
  failure,
  makeDomain,
  unique,
  zone_id,
} from "../helpers.ts";

afterAll(cleanUp);

const invalid = {
  status: 422,
  code: "2007",
  matched: { kind: "invalid input" },
};

test("a create without a name, or with one outside the zone, relative or malformed, is refused", async () => {
  for (const body of [
    {},
    { name: "bp-es.example.com" },
    { name: unique("relative") },
    { name: `a b.${domain("space")}` },
  ])
    expect(
      await failure(email.createSendingDomain({ zone_id, ...body } as never)),
      JSON.stringify(body),
    ).toMatchObject(invalid);
});

test("a wildcard name is refused without the entitlement", async () => {
  expect(
    await failure(
      email.createSendingDomain({ zone_id, name: `*.${domain("wild")}` }),
    ),
  ).toMatchObject({ status: 403, code: "2067", matched: { kind: "refused" } });
});

test("every call on an unknown tag is refused", async () => {
  const at = { zone_id, subdomain_id: "0".repeat(32) };
  for (const call of [
    () => email.getSendingDomain(at),
    () => email.updateSendingDomain({ ...at, preview_enabled: true }),
    () => email.deleteSendingDomain(at),
    () => email.listSendingDomainRecords(at),
    () => email.getSendingDomainDnsStatus(at),
    () => email.fixSendingDomainRecords(at),
    () =>
      email.getSendingDomainComplaints({
        ...at,
        start_at: "2026-12-01T00:00:00Z",
        end_at: "2026-12-02T00:00:00Z",
      }),
  ])
    expect(await failure(call()), String(call)).toMatchObject({
      status: 404,
      code: "2033",
      matched: { kind: "not found" },
    });
});

test("the complaint count needs both ends of a window of at most seven days", async () => {
  const { tag } = await makeDomain("complaints");
  const count = (start_at?: string, end_at?: string) =>
    email.getSendingDomainComplaints({
      zone_id,
      subdomain_id: tag,
      start_at,
      end_at,
    } as never);
  expect(
    await count("2026-12-01T00:00:00Z", "2026-12-08T00:00:00Z"),
  ).toMatchObject({ complaints: 0 });
  const refused = {
    status: 422,
    code: "2011",
    matched: { kind: "invalid input" },
  };
  for (const window of [
    ["2026-12-01T00:00:00Z", "2026-12-08T00:00:01Z"],
    ["2026-12-01T00:00:00Z", undefined],
    [undefined, "2026-12-08T00:00:00Z"],
  ] as const)
    expect(await failure(count(...window))).toMatchObject(refused);
});
