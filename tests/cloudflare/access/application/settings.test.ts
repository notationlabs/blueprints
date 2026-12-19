import { afterAll, expect, test } from "vitest";
import {
  access,
  account_id,
  bothRoutes,
  cleanUp,
  makeApplication,
} from "../helpers.ts";

afterAll(cleanUp);

test("PATCH settings keeps the setting that it omits and PUT settings resets it, and the application's GET returns them, through the account and the zone", async () => {
  for (const [label, route] of bothRoutes) {
    const app = await makeApplication(label);
    const at = { ...route.scope, app_id: app.id };
    const read = async () => {
      const { allow_iframe, skip_interstitial } = await route.get(at);
      return { allow_iframe, skip_interstitial };
    };
    const iframe = { allow_iframe: true, skip_interstitial: false };
    const both = { allow_iframe: true, skip_interstitial: true };
    const skip = { allow_iframe: false, skip_interstitial: true };
    const none = { allow_iframe: false, skip_interstitial: false };
    expect(await read()).toEqual({});
    for (const [call, sent, result] of [
      [route.patchSettings, { allow_iframe: true }, iframe],
      [route.patchSettings, { skip_interstitial: true }, both],
      [route.patchSettings, {}, both],
      [route.putSettings, { skip_interstitial: true }, skip],
      [route.putSettings, {}, none],
    ] as const) {
      expect(await call({ ...at, ...sent })).toEqual(result);
      const { allow_iframe = false, skip_interstitial = false } = await read();
      expect({ allow_iframe, skip_interstitial }).toEqual(result);
    }
  }
});

test("a PUT of the application without the settings removes them", async () => {
  const app = await makeApplication("reset");
  const at = { account_id, app_id: app.id };
  await access.updateApplicationSettings({
    ...at,
    allow_iframe: true,
    skip_interstitial: true,
  });
  const updated = await access.updateApplication({
    ...at,
    name: app.name,
    type: "self_hosted",
    domain: app.domain,
  });
  expect(updated).not.toHaveProperty("allow_iframe");
  expect(updated).not.toHaveProperty("skip_interstitial");
});
