import { expect, test } from "vitest";
import { dns, zone_id } from "../helpers.ts";

// Signing the test zone would change a domain that others use, so this only
// reads it.
test("the GET of a zone without DNSSEC returns the status disabled and nulls", async () => {
  expect(await dns.getDnssec({ zone_id })).toEqual({
    status: "disabled",
    algorithm: null,
    digest: null,
    digest_algorithm: null,
    digest_type: null,
    ds: null,
    flags: null,
    key_tag: null,
    key_type: null,
    public_key: null,
  });
});
