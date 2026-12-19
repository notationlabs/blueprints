import { afterAll, expect, test } from "vitest";
import {
  access,
  account_id,
  bothRoutes,
  cleanUp,
  deleteWithCa,
  hostname,
  makeApplication,
  nobody,
  refusal,
  withStatus,
} from "../helpers.ts";

afterAll(cleanUp);

const none = {
  status: 404,
  code: 12112,
  message: "gateway_ca_not_found",
  chain: [],
};

test("a create makes a key for the application's aud, and the GET and the list return the same CA, through the account and the zone", async () => {
  for (const [label, route] of bothRoutes) {
    const app = await makeApplication(label);
    const created = await route.createCa({ ...route.scope, app_id: app.id });
    expect(created).toEqual({
      id: expect.stringMatching(/^[0-9a-f-]{36}$/),
      aud: app.aud,
      public_key: expect.stringMatching(
        /^ecdsa-sha2-nistp256 \S+ open-ssh-ca@cloudflareaccess\.org\n?$/,
      ),
    });
    for (const [, other] of bothRoutes) {
      const at = { ...other.scope, app_id: app.id };
      expect(await other.getCa(at)).toEqual(created);
      const { result } = await other.listCas(other.scope);
      expect(result.find((ca: any) => ca.id === created.id)).toEqual(created);
    }
  }
});

test("a second create is refused with 409, code 12118, and leaves the CA as it was", async () => {
  const app = await makeApplication("again");
  const ca = await access.createApplicationCa({ account_id, app_id: app.id });
  for (const [, route] of bothRoutes) {
    const at = { ...route.scope, app_id: app.id };
    expect(await refusal(route.createCa(at))).toMatchObject({
      status: 409,
      code: 12118,
      message: "app_ca_already_exists",
    });
    expect(await route.getCa(at)).toEqual(ca);
  }
});

test("a DELETE answers 202 with the id, and with an empty id when there is no CA, and a new CA has another id and key", async () => {
  for (const [label, route] of bothRoutes) {
    const app = await makeApplication(label);
    const at = { ...route.scope, app_id: app.id };
    const first = await route.createCa(at);
    expect(
      await deleteWithCa(() => withStatus(() => route.removeCa(at))),
    ).toEqual({ status: 202, result: { id: first.id } });
    expect(await refusal(route.getCa(at))).toEqual(none);
    expect(await withStatus(() => route.removeCa(at))).toEqual({
      status: 202,
      result: { id: "" },
    });
    const second = await route.createCa(at);
    expect(second.id).not.toBe(first.id);
    expect(second.public_key).not.toBe(first.public_key);
    expect(second.aud).toBe(first.aud);
  }
});

test("GET fails with 404, code 12112, for an application without a CA, and each call with 404, code 11021, for a missing application", async () => {
  const app = await makeApplication("missing");
  for (const [, route] of bothRoutes) {
    const at = { ...route.scope, app_id: app.id };
    expect(await refusal(route.getCa(at))).toEqual(none);
    const absent = { ...route.scope, app_id: nobody };
    for (const send of [route.createCa, route.getCa, route.removeCa]) {
      expect(await refusal(send(absent))).toMatchObject({
        status: 404,
        code: 11021,
      });
    }
  }
});

test("deleting the application deletes its CA", async () => {
  const app = await makeApplication("deleted");
  const at = { account_id, app_id: app.id };
  const ca = await access.createApplicationCa(at);
  await deleteWithCa(() => access.deleteApplication(at));
  const { result } = await access.listApplicationCas({
    account_id,
    per_page: 1000,
  });
  expect(result.map((entry) => entry.id)).not.toContain(ca.id);
  expect((await refusal(access.getApplicationCa(at))).code).toBe(11021);
});

test("a PUT of the application keeps its CA", async () => {
  const app = await makeApplication("put");
  const at = { account_id, app_id: app.id };
  const ca = await access.createApplicationCa(at);
  await access.updateApplication({
    ...at,
    name: app.name,
    type: "self_hosted",
    domain: app.domain,
    session_duration: "1h",
  });
  expect(await access.getApplicationCa(at)).toEqual(ca);
});

test("an application of every type can have a CA", async () => {
  const target_attributes = { hostname: ["bp-none"] };
  const ssh = { port: 22, protocol: "SSH" as const, target_attributes };
  for (const [type, input] of Object.entries({
    self_hosted: { domain: hostname("ca") },
    ssh: { domain: hostname("ca") },
    vnc: { domain: hostname("ca") },
    rdp: {
      domain: hostname("ca"),
      target_criteria: [{ ...ssh, port: 3389, protocol: "RDP" as const }],
    },
    mcp: {
      destinations: [
        { type: "via_mcp_server_portal" as const, mcp_server_id: "bp-none" },
      ],
    },
    mcp_portal: { domain: hostname("ca") },
    saas: { saas_app: { auth_type: "saml" as const } },
    proxy_endpoint: { domain: "bpacctests.proxy.cloudflare-gateway.com" },
    bookmark: { domain: "https://example.com" },
    infrastructure: { target_criteria: [ssh] },
  })) {
    const app = await makeApplication("ca", { type: type as never, ...input });
    const ca = await access.createApplicationCa({ account_id, app_id: app.id });
    expect(ca.aud, type).toBe(app.aud);
  }
});

test("the list is paged, with 100 CAs on a page by default, through the account and the zone", async () => {
  const made: string[] = [];
  for (let i = 0; i < 2; i++) {
    const app = await makeApplication("paging");
    const ca = await access.createApplicationCa({ account_id, app_id: app.id });
    made.push(ca.id);
  }
  for (const [, route] of bothRoutes) {
    const { result_info } = await route.listCas(route.scope);
    expect(result_info).toMatchObject({ page: 1, per_page: 100 });
    const pages: string[] = [];
    for (let page = 1; page <= result_info.total_count + 1; page++) {
      const { result } = await route.listCas({
        ...route.scope,
        per_page: 1,
        page,
      });
      expect(result).toHaveLength(page <= result_info.total_count ? 1 : 0);
      pages.push(...result.map((ca: { id: string }) => ca.id));
    }
    expect(new Set(pages).size).toBe(result_info.total_count);
    expect(pages).toEqual(expect.arrayContaining(made));
  }
});
