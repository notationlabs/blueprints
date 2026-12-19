import { expect, test } from "vitest";
import { failure, routing, zoneId as zone_id } from "../helpers.ts";

const unknown = "0".repeat(32);

test("the list returns the routes of the zone, each with its id and pattern", async () => {
  const routes = await routing.listRoutes({ zone_id });
  expect(routes).toEqual(
    routes.map(() =>
      expect.objectContaining({
        id: expect.any(String),
        pattern: expect.any(String),
      }),
    ),
  );
});

test("a GET of an unknown route is refused with the error for an unknown Worker", async () => {
  expect(
    await failure(routing.getRoute({ zone_id, route_id: unknown })),
  ).toMatchObject({
    status: 404,
    code: "10007",
    matched: { kind: "not found" },
  });
});

test("the list of an unknown zone is refused as a missing permission", async () => {
  expect(await failure(routing.listRoutes({ zone_id: unknown }))).toMatchObject(
    { status: 403, code: "10000", matched: { kind: "permission" } },
  );
});
