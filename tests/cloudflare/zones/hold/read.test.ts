import { expect, test } from "vitest";
import { zone_id, zones } from "../helpers.ts";

test("the GET of a zone that has no hold returns hold false", async () => {
  expect(await zones.getHold({ zone_id })).toEqual({
    hold: false,
    hold_after: null,
    include_subdomains: false,
  });
});
