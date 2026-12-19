import { expect, test } from "vitest";
import { dns, failure } from "./helpers.ts";

test("the calls of a zone that doesn't exist, or that the token can't reach, are refused as a missing permission", async () => {
  const at = { zone_id: "0".repeat(32) };
  for (const send of [
    () => dns.listRecords(at),
    () => dns.getDnsSettings(at),
    () => dns.getDnssec(at),
  ])
    expect(await failure(send())).toMatchObject({
      status: 403,
      code: "10000",
      matched: { kind: "permission" },
    });
});
