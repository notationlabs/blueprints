import { expect, test } from "vitest";
import { failure, routing, zoneId as zone_id } from "../helpers.ts";

test("the list of a zone without routes is empty", async () => {
  expect(await routing.listRoutes({ zone_id })).toEqual([]);
});

test("a GET of an unknown route is refused with the error for an unknown Worker", async () => {
  expect(
    await failure(routing.getRoute({ zone_id, route_id: "0".repeat(32) })),
  ).toMatchObject({
    status: 404,
    code: "10007",
    matched: { kind: "not found" },
  });
});
