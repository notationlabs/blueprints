import { afterAll, afterEach, beforeAll, expect, test } from "vitest";
import {
  access,
  account_id,
  cleanUp,
  deleteApplications,
  everyone,
  makeApplication,
  makeOrigin,
  makePolicy,
  makeServiceToken,
  raw,
  until as untilOnce,
  visit,
} from "../helpers.ts";

afterAll(cleanUp);

// The servers of the edge learn of a change at different times, and each visit
// can reach another one. This waits until `check` gives a value ten times in a
// row, and returns the last one.
async function until<T>(check: () => Promise<T>) {
  let inARow = 0;
  return untilOnce(async () => {
    for (;;) {
      const value = await check();
      if (!value) {
        inARow = 0;
        return undefined;
      }
      if (++inARow === 10) return value;
    }
  });
}

type Policies = { id: string; precedence?: number }[];

let host: string;
let first: Awaited<ReturnType<typeof makeServiceToken>>;
let second: Awaited<ReturnType<typeof makeServiceToken>>;

beforeAll(async () => {
  // These tests describe an organization without strict service token
  // authentication, which changes how Access refuses a request.
  const organization = await raw(
    "GET /accounts/{account_id}/access/organizations",
  );
  expect(organization.strict_service_token_auth ?? false).toBe(false);
  ({ host } = await makeOrigin());
  first = await makeServiceToken();
  second = await makeServiceToken();
});

const only = (token: { id: string }) => [
  { service_token: { token_id: token.id } },
];
const isLogin = (v: { status: number; location: string }) =>
  v.status === 302 && v.location.includes("/cdn-cgi/access/login/");

async function protect(
  label: string,
  policies: Policies,
  input: Parameters<typeof makeApplication>[1] = {},
) {
  const app = await makeApplication(label, {
    domain: host,
    policies,
    ...input,
  });
  const put = (changes: Parameters<typeof makeApplication>[1]) =>
    access.updateApplication({
      account_id,
      app_id: app.id,
      name: app.name,
      type: "self_hosted",
      domain: host,
      ...changes,
    });
  // Access is in front of the origin when a request without credentials is
  // answered by something else.
  await until(async () => (await visit(host)).jwt === undefined);
  return { app, put };
}

// Every test starts with the hostname open.
afterEach(async () => {
  await deleteApplications();
  await until(async () => (await visit(host)).jwt === null);
});

test("Access protects the hostname within seconds of the create and frees it within seconds of the delete", async () => {
  expect((await visit(host)).jwt).toBeNull();
  const started = Date.now();
  const { app } = await protect("protect", []);
  expect(Date.now() - started).toBeLessThan(60_000);
  const deleted = Date.now();
  await access.deleteApplication({ account_id, app_id: app.id });
  await until(async () => (await visit(host)).jwt === null);
  expect(Date.now() - deleted).toBeLessThan(60_000);
});

test("an application without policies, or with only policies that do not match, sends a visitor to the login page", async () => {
  const service = await makePolicy("service", {
    decision: "non_identity",
    include: only(first),
  });
  const deny = await makePolicy("deny", { decision: "deny" });
  const { put } = await protect("denied", []);
  const login = async () => isLogin(await visit(host, "/", first.headers));
  const accepted = async () => (await visit(host, "/", first.headers)).jwt;
  await until(login);
  // The token is let in between the two, so that each login page comes from
  // the change before it.
  await put({ policies: [{ id: service.id }] });
  await until(accepted);
  await put({ policies: [{ id: deny.id }] });
  await until(login);
  await put({ policies: [{ id: service.id }] });
  await until(accepted);
  await put({ policies: [] });
  await until(login);
});

test("a service token that a non_identity policy includes reaches the origin, with a JWT whose aud is the application's aud", async () => {
  const policy = await makePolicy("service", {
    decision: "non_identity",
    include: only(first),
  });
  const { app } = await protect("service", [{ id: policy.id }]);
  const { jwt, cookies } = await until(async () => {
    const answer = await visit(host, "/", first.headers);
    return answer.jwt && answer;
  });
  expect([jwt!.aud].flat()).toEqual([app.aud]);
  expect(jwt!.common_name).toBe(first.headers["CF-Access-Client-Id"]);
  expect(cookies.some((c) => c.startsWith("CF_Authorization="))).toBe(true);
  // Another token, and a wrong secret, do not.
  expect((await visit(host, "/", second.headers)).jwt).toBeUndefined();
  const wrong = { ...first.headers, "CF-Access-Client-Secret": "wrong" };
  expect((await visit(host, "/", wrong)).jwt).toBeUndefined();
});

test("a non_identity policy is applied before a deny policy that has a lower precedence", async () => {
  const deny = await makePolicy("deny", { decision: "deny" });
  const service = await makePolicy("service", {
    decision: "non_identity",
    include: only(first),
  });
  const { app } = await protect("order", [
    { id: deny.id, precedence: 1 },
    { id: service.id, precedence: 2 },
  ]);
  await until(async () => (await visit(host, "/", first.headers)).jwt);
  expect((await visit(host, "/", second.headers)).jwt).toBeUndefined();
});

test("of two policies of the same kind that match, the one with the lowest precedence is applied", async () => {
  const policy = (label: string, session_duration: string) =>
    makePolicy(label, {
      decision: "non_identity",
      include: only(first),
      session_duration,
    });
  const half = await policy("half", "30m");
  const whole = await policy("whole", "1h");
  const { put } = await protect("precedence", [
    { id: half.id, precedence: 1 },
    { id: whole.id, precedence: 2 },
  ]);
  const lasts = (seconds: number) =>
    until(async () => {
      const { jwt } = await visit(host, "/", first.headers);
      return jwt && jwt.exp - jwt.iat === seconds;
    });
  await lasts(30 * 60);
  await put({
    policies: [
      { id: half.id, precedence: 2 },
      { id: whole.id, precedence: 1 },
    ],
  });
  await lasts(60 * 60);
});

test("a policy's session_duration replaces the application's in the JWT", async () => {
  const short = await makePolicy("short", {
    decision: "non_identity",
    include: only(first),
    session_duration: "30m",
  });
  const plain = await makePolicy("plain", {
    decision: "non_identity",
    include: only(second),
  });
  const { app } = await protect(
    "duration",
    [{ id: short.id }, { id: plain.id }],
    { session_duration: "2h" },
  );
  const lifetime = (token: typeof first) =>
    until(async () => {
      const { jwt } = await visit(host, "/", token.headers);
      return jwt && jwt.exp - jwt.iat;
    });
  expect(await lifetime(first)).toBe(30 * 60);
  expect(await lifetime(second)).toBe(2 * 60 * 60);
});

test("a match of exclude, or a miss of require, stops a policy from matching", async () => {
  const input = {
    decision: "non_identity" as const,
    include: [{ any_valid_service_token: {} }],
  };
  const policy = await makePolicy("veto", input);
  const { app } = await protect("veto", [{ id: policy.id }]);
  const change = (rules: object) =>
    access.updatePolicy({
      account_id,
      policy_id: policy.id,
      name: policy.name,
      ...input,
      ...rules,
    });
  // Every step changes what the first token gets, so that a stale answer
  // can't pass for a new one. The second token shows that the policy still
  // works for others.
  const accepted = (token: typeof first) => async () =>
    (await visit(host, "/", token.headers)).jwt;
  const refused = (token: typeof first) => async () =>
    (await visit(host, "/", token.headers)).jwt === undefined;
  await until(accepted(first));
  await change({ exclude: only(first) });
  await until(refused(first));
  await until(accepted(second));
  await change({ require: only(first) });
  await until(accepted(first));
  await until(refused(second));
});

test("a change to a reusable policy reaches each application that uses it within seconds, and bypass opens the hostname", async () => {
  const policy = await makePolicy("bypass", { decision: "deny" });
  const policies = [{ id: policy.id }];
  const paths = ["/one", "/two"];
  for (const path of paths) {
    await makeApplication("bypass", { domain: host + path, policies });
  }
  const all = (jwt: null | undefined) => async () => {
    const visits = await Promise.all(paths.map((path) => visit(host, path)));
    return visits.every((v) => v.jwt === jwt);
  };
  await until(all(undefined));
  const started = Date.now();
  await access.updatePolicy({
    account_id,
    policy_id: policy.id,
    name: policy.name,
    decision: "bypass",
    include: everyone,
  });
  await until(all(null));
  expect(Date.now() - started).toBeLessThan(60_000);
});

test("with service_auth_401_redirect, a refused request to an application with a service token policy answers 401 and not 403", async () => {
  const policy = await makePolicy("service", {
    decision: "non_identity",
    include: only(first),
  });
  const policies = [{ id: policy.id }];
  const { app, put } = await protect("status", policies);
  await until(async () => (await visit(host)).status === 403);
  await put({ service_auth_401_redirect: true });
  await until(async () => (await visit(host)).status === 401);
});

test("with options_preflight_bypass, a CORS preflight request reaches the origin, and other OPTIONS requests don't, and neither does a preflight when the application has no policies", async () => {
  const deny = await makePolicy("deny", { decision: "deny" });
  const { put } = await protect("options", [{ id: deny.id }]);
  const options = async (headers = {}) =>
    (await visit(host, "/", headers, "OPTIONS")).jwt;
  const preflight = {
    origin: "https://example.com",
    "access-control-request-method": "GET",
  };
  await until(async () => (await options(preflight)) === undefined);
  await put({ options_preflight_bypass: true });
  await until(async () => (await options(preflight)) === null);
  expect(await options()).toBeUndefined();
  expect((await visit(host)).jwt).toBeUndefined();
  await put({ options_preflight_bypass: true, policies: [] });
  await until(async () => (await options(preflight)) === undefined);
});

test("an application of a path is applied to the path and the paths below it, before the application of the hostname", async () => {
  const deny = await makePolicy("deny", { decision: "deny" });
  const bypass = await makePolicy("bypass", { decision: "bypass" });
  const { app } = await protect("host", [{ id: deny.id }]);
  const path = await makeApplication("path", {
    domain: `${host}/open`,
    policies: [{ id: bypass.id }],
  });
  await until(async () => (await visit(host, "/open")).jwt === null);
  await until(async () => (await visit(host, "/open/below")).jwt === null);
  expect((await visit(host, "/opened")).jwt).toBeUndefined();
  expect((await visit(host, "/")).jwt).toBeUndefined();
  await access.deleteApplication({ account_id, app_id: path.id });
  await until(async () => (await visit(host, "/open")).jwt === undefined);
});

test("a * in a domain matches any characters, also a slash, and the application of a longer path or of the whole hostname is applied before the one with the *", async () => {
  const deny = await makePolicy("deny", { decision: "deny" });
  const bypass = await makePolicy("bypass", { decision: "bypass" });
  const [name, ...zone] = host.split(".");
  // Matches only the hostname of this file.
  await protect("label", [{ id: deny.id }], {
    domain: `${name!.slice(0, -1)}*.${zone.join(".")}`,
  });
  const open = { policies: [{ id: bypass.id }] };
  const closed = { policies: [{ id: deny.id }] };
  const opens = async (paths: Record<string, boolean>) => {
    for (const [path, isOpen] of Object.entries(paths)) {
      await until(async () => {
        const { jwt } = await visit(host, path);
        return (jwt === null) === isOpen;
      });
    }
  };
  const part = await makeApplication("part", {
    domain: `${host}/open*`,
    ...open,
  });
  await makeApplication("part", { domain: `${host}/openly`, ...closed });
  await opens({
    "/open": true,
    "/opened": true,
    "/open/a/b": true,
    "/other": false,
    "/openly": false,
    "/openly/a": false,
  });
  await access.deleteApplication({ account_id, app_id: part.id });
  await makeApplication("below", { domain: `${host}/open/*`, ...open });
  await makeApplication("middle", { domain: `${host}/a/*/c`, ...open });
  await opens({
    "/open": false,
    "/opened": false,
    "/open/": true,
    "/open/a/b": true,
    "/a/b/c": true,
    "/a/b/b/c": true,
    "/a/b/c/d": true,
    "/a/b": false,
  });
  // The whole hostname, beside the one with the * in its label.
  await makeApplication("host", { domain: host, ...open });
  await opens({ "/other": true });
});

test("an override opens the path that it names and not the paths below it", async () => {
  const { app } = await protect("override", [], {
    domain: undefined,
    destinations: [
      {
        type: "public",
        uri: host,
        overrides: [{ path_pattern: "/open", behavior: "public" }],
      },
    ],
  });
  await until(async () => (await visit(host, "/open")).jwt === null);
  expect((await visit(host, "/open/below")).jwt).toBeUndefined();
  expect((await visit(host, "/")).jwt).toBeUndefined();
});

// An application with these policies, and the cookie of a session in it.
async function session(label: string, others: Policies) {
  const policy = await makePolicy(label, {
    decision: "non_identity",
    include: only(first),
  });
  const { app } = await protect(label, [{ id: policy.id }, ...others]);
  const { cookies } = await until(async () => {
    const answer = await visit(host, "/", first.headers);
    return answer.jwt && answer;
  });
  const cookie = cookies
    .find((c) => c.startsWith("CF_Authorization="))!
    .split(";")[0]!;
  return {
    app,
    withCookie: async () => (await visit(host, "/", { cookie })).jwt,
  };
}

test("revoke_tokens ends a session within seconds, and a new request with the service token is accepted", async () => {
  const deny = await makePolicy("deny", { decision: "deny" });
  const { app, withCookie } = await session("revoke", [{ id: deny.id }]);
  await until(withCookie);
  const started = Date.now();
  await access.revokeApplicationTokens({ account_id, app_id: app.id });
  await until(async () => (await withCookie()) === undefined);
  expect(Date.now() - started).toBeLessThan(60_000);
  await until(async () => (await visit(host, "/", first.headers)).jwt);
});

test("an application whose policies are all non_identity refuses the cookie of a session, and takes only the service token", async () => {
  const { withCookie } = await session("cookie", []);
  for (let i = 0; i < 10; i++) {
    expect(await withCookie()).toBeUndefined();
    await until(async () => (await visit(host, "/", first.headers)).jwt);
  }
});
