import { afterAll, expect, test } from "vitest";
import {
  access,
  account_id,
  bothRoutes,
  cleanUp,
  makeApplication,
  nobody,
  refusal,
  removeApplication,
  settle,
  until,
} from "../helpers.ts";

afterAll(cleanUp);

const none = {
  status: 404,
  code: 12112,
  message: "gateway_ca_not_found",
  chain: [],
};

// The DELETE can fail with code 12055 for some seconds after the create, so it
// is sent again.
const removeCa = (send: () => Promise<unknown>) =>
  until(async () => {
    const r = await settle(send());
    if (!r.ok && r.error.code !== "12055") throw r.error;
    return r.ok && r.body;
  });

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
    expect(await removeCa(() => route.removeCa(at))).toEqual({ id: first.id });
    expect(await refusal(route.getCa(at))).toEqual(none);
    expect(await route.removeCa(at)).toEqual({ id: "" });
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
  await removeApplication(app.id);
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

test("for some seconds after a CA is created, a DELETE of the CA can fail with 500, code 12055, and a DELETE of the application with 500, code 10001, and both succeed when they are sent again", async () => {
  // Most of these DELETEs succeed, so each is tried on new applications until
  // one fails.
  const failsOnce = async (
    remove: (at: { account_id: string; app_id: string }) => Promise<unknown>,
    code: string,
  ) => {
    for (let tries = 0; tries < 25; tries++) {
      const app = await makeApplication("fresh");
      const at = { account_id, app_id: app.id };
      const ca = await access.createApplicationCa(at);
      const r = await settle(remove(at));
      if (r.ok) continue;
      expect(r.error).toMatchObject({ status: 500, code });
      // Nothing was deleted.
      expect(await access.getApplication(at)).toEqual(app);
      expect(await access.getApplicationCa(at)).toEqual(ca);
      const created = Date.now();
      await until(async () => {
        const again = await settle(remove(at));
        if (!again.ok) expect(again.error.code).toBe(code);
        return again.ok;
      });
      expect(Date.now() - created).toBeLessThan(60_000);
      return;
    }
    throw new Error(`no DELETE failed with code ${code}`);
  };
  await failsOnce(access.deleteApplicationCa, "12055");
  await failsOnce(access.deleteApplication, "10001");
});
