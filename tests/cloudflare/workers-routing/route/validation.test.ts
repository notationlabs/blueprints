import { afterAll, expect, test } from "vitest";
import {
  cleanUp,
  failure,
  host,
  makeRoute,
  makeWorker,
  ownRoutes,
  routing,
  unique,
  zoneId as zone_id,
  zoneName,
} from "../helpers.ts";

afterAll(cleanUp);

/** Sends the params to a POST and to a PUT, and returns the two errors. */
async function refusals(params: { pattern?: string; script?: string }) {
  const pattern = `${host("put")}/*`;
  const { id: route_id } = await makeRoute(pattern);
  const errors = [
    await failure(routing.createRoute({ zone_id, ...params } as never)),
    await failure(
      routing.replaceRoute({ zone_id, route_id, ...params } as never),
    ),
  ];
  expect(await routing.getRoute({ zone_id, route_id })).toMatchObject({
    pattern,
    script: null,
  });
  return errors;
}

const invalid = {
  status: 400,
  code: "10022",
  matched: { kind: "invalid input" },
};

test("a create or a PUT with the pattern of another route is refused, with any Worker or none, and changes nothing", async () => {
  const [script, other] = [
    await makeWorker("taken"),
    await makeWorker("other"),
  ];
  const pattern = `${host("taken")}/*`;
  const made = await makeRoute(pattern, script);
  for (const params of [
    { pattern, script },
    { pattern, script: other },
    { pattern },
  ]) {
    for (const error of await refusals(params)) {
      expect(error).toMatchObject({
        status: 409,
        code: "10020",
        matched: { kind: "already exists" },
      });
    }
  }
  expect(await routing.getRoute({ zone_id, route_id: made.id })).toEqual(made);
  expect((await ownRoutes()).filter((r) => r.pattern === pattern)).toHaveLength(
    1,
  );
});

test("patterns that differ in the scheme, or in the case of the host name or the path, are different patterns", async () => {
  const name = host("Case");
  const patterns = [
    `${name.toLowerCase()}/a/*`,
    `${name}/a/*`,
    `${name.toLowerCase()}/A/*`,
    `http://${name.toLowerCase()}/a/*`,
    `https://${name.toLowerCase()}/a/*`,
  ];
  for (const pattern of patterns) await makeRoute(pattern);
  const made = (await ownRoutes()).map((route) => route.pattern);
  expect(made).toEqual(expect.arrayContaining(patterns));
});

test("a pattern is returned as it was sent, with a wildcard, without a path, with encoded, Unicode and repeated characters, and for a name that only ends in the zone's name", async () => {
  const name = host("sent");
  for (const pattern of [
    name,
    `${name}/`,
    `*.${name}/*`,
    `*${name}/*`,
    `http://${name}/*`,
    `${name}/a b/*`,
    `${name}/a%20b/%C3%A9%2f%7e/*`,
    `${name}/café/*`,
    `${unique("bücher")}.${zoneName}/*`,
    `${name}/a/../b/./*`,
    `${name}//a//*`,
    `${name}/a+b,c;d=e&f@g:h!$'()/*`,
    // Cloudflare only compares the end of the host name with the zone's name.
    `${unique("no-dot")}${zoneName}/*`,
  ]) {
    const { id: route_id } = await makeRoute(pattern);
    const route = await routing.getRoute({ zone_id, route_id });
    expect(route.pattern).toBe(pattern);
  }
});

test("a pattern outside the zone, or whose zone name has upper-case letters or a port, is refused", async () => {
  for (const pattern of [
    `${unique("outside")}.example.com/*`,
    `${unique("upper")}.${zoneName.toUpperCase()}/*`,
    `${host("port")}:8080/*`,
  ]) {
    for (const error of await refusals({ pattern })) {
      expect(error).toMatchObject(invalid);
      expect(error.message).toBe(
        `Route pattern must include zone name: ${zoneName}`,
      );
    }
  }
});

test("a pattern with a query string is refused", async () => {
  const pattern = `${host("query")}/a?b=c*`;
  for (const error of await refusals({ pattern })) {
    expect(error).toMatchObject(invalid);
    expect(error.message).toBe(
      `Route pattern should not have query parameters ${pattern}`,
    );
  }
});

test("a pattern with a wildcard anywhere but the start of the host name and the end of the path is refused", async () => {
  for (const pattern of [
    `${unique("mid")}-*.${zoneName}/*`,
    `${host("bare")}*`,
    `${host("path")}/a/*/b`,
    `${host("twice")}/a**`,
  ]) {
    for (const error of await refusals({ pattern })) {
      expect(error).toMatchObject(invalid);
      expect(error.message).toBe(
        `Route pattern may only contain wildcards at the beginning of the hostname and the end of the path: ${pattern}`,
      );
    }
  }
});

test("a pattern with a scheme other than http and https in lower case, or with a host name that ends in a dot, is refused", async () => {
  for (const pattern of [
    `ftp://${host("scheme")}/*`,
    `HTTPS://${host("scheme")}/*`,
    `${host("dot")}./*`,
  ]) {
    for (const error of await refusals({ pattern })) {
      expect(error).toMatchObject(invalid);
      expect(error.message).toBe(
        `Could not understand route pattern ${pattern}, please try a different pattern`,
      );
    }
  }
});

test("a create or a PUT without a pattern, or with an empty one, is refused", async () => {
  for (const params of [{}, { pattern: "" }]) {
    for (const error of await refusals(params)) {
      expect(error).toMatchObject(invalid);
      expect(error.message).toBe("Route pattern must include zone name: ");
    }
  }
});

test("a create or a PUT with a value of the wrong type is refused", async () => {
  const pattern = `${host("type")}/*`;
  for (const params of [
    { pattern: 5 },
    { pattern, script: 5 },
    { pattern, request_limit_fail_open: "true" },
  ]) {
    for (const error of await refusals(params as never)) {
      expect(error).toMatchObject({
        status: 400,
        code: "10026",
        matched: { kind: "invalid input" },
      });
      expect(error.message).toBe(
        "Could not parse request body. Please ensure the request is valid and try again.",
      );
    }
  }
});

test("a create or a PUT with a Worker that doesn't exist, or with an empty script, is refused", async () => {
  for (const script of [unique("nowhere"), ""]) {
    const pattern = `${host("missing")}/*`;
    for (const error of await refusals({ pattern, script })) {
      expect(error).toMatchObject({
        status: 400,
        code: "10019",
        matched: { kind: "invalid input" },
      });
    }
  }
});
