import { expect, test } from "vitest";
import { failure, unknown, zone_id, zones } from "../helpers.ts";

test("the GET of a zone that has no hold returns hold false", async () => {
  expect(await zones.getHold({ zone_id })).toEqual({
    hold: false,
    hold_after: null,
    include_subdomains: false,
  });
});

test("a GET of an unknown zone is refused as a missing permission", async () => {
  expect(await failure(zones.getHold({ zone_id: unknown }))).toMatchObject({
    status: 403,
    code: "10000",
    matched: { kind: "permission" },
  });
});
