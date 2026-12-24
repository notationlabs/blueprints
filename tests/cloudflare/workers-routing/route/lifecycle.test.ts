import { afterAll, expect, test } from "vitest";
import {
  cleanUp,
  deleteWorker,
  failure,
  host,
  makeRoute,
  makeWorker,
  routing,
  zoneId as zone_id,
} from "../helpers.ts";

afterAll(cleanUp);

const listed = async (id: string) =>
  (await routing.listRoutes({ zone_id })).find((route) => route.id === id);

test("a create returns the route, and the GET and the list return the same at once", async () => {
  const script = await makeWorker("create");
  const pattern = `${host("create")}/images/*`;
  const made = await makeRoute(pattern, script);
  expect(made).toEqual({
    id: expect.stringMatching(/^[0-9a-f]{32}$/),
    pattern,
    script,
    request_limit_fail_open: false,
  });
  expect(await routing.getRoute({ zone_id, route_id: made.id })).toEqual(made);
  expect(await listed(made.id)).toEqual(made);
});

test("a route that was created without a Worker has null as its script", async () => {
  const made = await makeRoute(`${host("none")}/*`);
  expect(made.script).toBeNull();
  const read = await routing.getRoute({ zone_id, route_id: made.id });
  expect(read.script).toBeNull();
  expect((await listed(made.id))?.script).toBeNull();
});

test("a PUT changes the pattern and the Worker and keeps the id, and a PUT without a script removes the Worker", async () => {
  const [first, second] = [await makeWorker("put"), await makeWorker("put")];
  const { id: route_id } = await makeRoute(`${host("put")}/*`, first);
  const pattern = `${host("moved")}/*`;
  const key = { zone_id, route_id };

  const changed = await routing.replaceRoute({
    ...key,
    pattern,
    script: second,
  });
  expect(changed).toMatchObject({ id: route_id, pattern, script: second });
  expect(await routing.getRoute(key)).toEqual(changed);
  expect(await listed(route_id)).toEqual(changed);

  const removed = await routing.replaceRoute({ ...key, pattern });
  expect(removed).toEqual({ ...changed, script: null } as never);
  expect(await routing.getRoute(key)).toEqual(removed);
  expect(await listed(route_id)).toEqual(removed);
});

test("a null script is the same as no script, in a create and in a PUT", async () => {
  const pattern = `${host("null")}/*`;
  const made = await routing.createRoute({
    zone_id,
    pattern,
    script: null,
  } as never);
  expect(made.script).toBeNull();
  const key = { zone_id, route_id: made.id, pattern };
  const script = await makeWorker("null");
  expect(await routing.replaceRoute({ ...key, script })).toMatchObject({
    script,
  });
  await routing.replaceRoute({ ...key, script: null } as never);
  expect(await routing.getRoute({ zone_id, route_id: made.id })).toMatchObject({
    script: null,
  });
});

test("a DELETE removes the route at once, a second DELETE and a PUT are refused, and the pattern can be used again with a new id", async () => {
  const pattern = `${host("delete")}/*`;
  const { id: route_id } = await makeRoute(pattern);
  const key = { zone_id, route_id };
  expect(await routing.deleteRoute(key)).toEqual({ id: route_id });
  expect(await listed(route_id)).toBeUndefined();
  expect(await failure(routing.getRoute(key))).toMatchObject({
    status: 404,
    code: "10007",
  });
  const missing = {
    status: 404,
    code: "10009",
    matched: { kind: "not found" },
  };
  expect(await failure(routing.deleteRoute(key))).toMatchObject(missing);
  expect(
    await failure(routing.replaceRoute({ ...key, pattern })),
  ).toMatchObject(missing);
  expect((await makeRoute(pattern)).id).not.toBe(route_id);
});

test("deleting a Worker without force succeeds and deletes its routes, and leaves the routes that it no longer answers", async () => {
  const [doomed, other] = [await makeWorker("gone"), await makeWorker("stay")];
  const own = [
    await makeRoute(`${host("gone")}/*`, doomed),
    await makeRoute(`${host("gone")}/*`, doomed),
  ];
  const pattern = `${host("stay")}/*`;
  const { id: moved } = await makeRoute(pattern, doomed);
  await routing.replaceRoute({
    zone_id,
    route_id: moved,
    pattern,
    script: other,
  });

  await deleteWorker(doomed);

  for (const { id } of own) {
    expect(await listed(id)).toBeUndefined();
    expect(
      await failure(routing.getRoute({ zone_id, route_id: id })),
    ).toMatchObject({ status: 404, code: "10007" });
  }
  expect(await listed(moved)).toMatchObject({ pattern, script: other });
});

test("request_limit_fail_open is false by default, can be set by a create and a PUT, and stays when a PUT leaves it out or sends null", async () => {
  const pattern = `${host("open")}/*`;
  const open = await routing.createRoute({
    zone_id,
    pattern,
    script: await makeWorker("open"),
    request_limit_fail_open: true,
  });
  expect(open.request_limit_fail_open).toBe(true);
  const key = { zone_id, route_id: open.id, pattern };
  const read = async () =>
    (await routing.getRoute({ zone_id, route_id: open.id }))
      .request_limit_fail_open;

  const script = await makeWorker("open");
  await routing.replaceRoute({ ...key, script });
  expect(await read()).toBe(true);
  expect(await routing.replaceRoute(key)).toMatchObject({ script: null });
  expect(await read()).toBe(true);
  await routing.replaceRoute({
    ...key,
    request_limit_fail_open: null,
  } as never);
  expect(await read()).toBe(true);
  await routing.replaceRoute({ ...key, request_limit_fail_open: false });
  expect(await read()).toBe(false);
  await routing.replaceRoute({ ...key, request_limit_fail_open: true });
  expect(await read()).toBe(true);

  const other = await makeRoute(`${host("closed")}/*`);
  expect(other.request_limit_fail_open).toBe(false);
});
