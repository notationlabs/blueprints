import { afterAll, expect, test } from "vitest";
import {
  call,
  CloudflareInvalidInputError,
} from "../../../../blueprints/cloudflare/transport.ts";
import {
  access,
  account_id,
  bothRoutes,
  cleanUp,
  hostname,
  makeApplication,
  refusal,
  unique,
  zone_id,
  until,
  zoneName,
} from "../helpers.ts";

afterAll(cleanUp);

type Query = Omit<Parameters<typeof access.listApplications>[0], "account_id">;
type List = Awaited<ReturnType<typeof access.listApplications>>;
const eachList = async (
  check: (list: (query: Query) => Promise<List>) => Promise<void>,
) => {
  for (const [, route] of bothRoutes) {
    await check((query) => route.list({ ...route.scope, ...query }));
  }
};

test("name, domain, aud and search match part of the value, and exact matches all of it, through the account and the zone", async () => {
  const name = unique("filter");
  const make = (suffix: string) =>
    makeApplication("filter", {
      name: name + suffix,
      domain: `${name}${suffix}.${zoneName}`,
    });
  const [a, b] = [await make("-a"), await make("-b")];
  const both = [a.id, b.id].sort();
  await eachList(async (list) => {
    const found = async (query: Query) =>
      (await list(query)).result.map((app) => app.id).sort();
    expect(await found({ name })).toEqual(both);
    expect(await found({ domain: name })).toEqual(both);
    expect(await found({ search: name })).toEqual(both);
    expect(await found({ search: `${name}-b` })).toEqual([b.id]);
    expect(await found({ aud: a.aud })).toEqual([a.id]);
    expect(await found({ aud: a.aud!.slice(0, 16) })).toEqual([a.id]);
    expect(await found({ name, exact: true })).toEqual([]);
    expect(await found({ name: a.name, exact: true })).toEqual([a.id]);
    expect(await found({ domain: name, exact: true })).toEqual([]);
    expect(await found({ domain: b.domain, exact: true })).toEqual([b.id]);
  });
});

test("search matches the name, the domain and the aud, and not the id or another member, through the account and the zone", async () => {
  const custom_deny_message = unique("message");
  const app = await makeApplication("search", {
    name: unique("name"),
    custom_deny_message,
  });
  await eachList(async (list) => {
    const finds = async (query: Query) =>
      (await list({ per_page: 1000, ...query })).result.some(
        (a) => a.id === app.id,
      );
    for (const search of [app.name!, app.domain!, app.aud!.slice(8, 40)]) {
      expect(await finds({ search }), search).toBe(true);
    }
    for (const search of [app.id, custom_deny_message]) {
      expect(await finds({ search }), search).toBe(false);
    }
  });
});

test("target_attributes finds the applications for a target in the account's list, and no application in the zone's list, which refuses a malformed one too", async () => {
  const target = unique("target");
  const app = await makeApplication("target", {
    type: "rdp",
    domain: hostname("target"),
    target_criteria: [
      {
        port: 3389,
        protocol: "RDP",
        target_attributes: { hostname: [target] },
      },
    ],
  });
  // In the zone's list, though it has no target.
  await makeApplication("target");
  // The zone's client doesn't have the parameter.
  const lists = {
    account: "GET /accounts/{account_id}/access/apps",
    zone: "GET /zones/{zone_id}/access/apps",
  };
  for (const [via, operation] of Object.entries(lists)) {
    const having = async (target_attributes: string) => {
      const answer = await call(operation, {
        path: via === "account" ? { account_id } : { zone_id },
        query: { target_attributes },
      });
      return (answer!.result as { id: string }[]).map((a) => a.id);
    };
    if (via === "account") {
      // The filter finds a new application after a moment.
      await until(async () => (await having(`hostname=${target}`)).length > 0);
    }
    expect(await having(`hostname=${target}`), via).toEqual(
      via === "account" ? [app.id] : [],
    );
    expect(await having(`hostname=${target}-other`), via).toEqual([]);
    expect(await refusal(having(`hostname:${target}`)), via).toMatchObject({
      status: 400,
      code: 12091,
    });
  }
});

test("the list is paged: per_page takes 1 to 1000, and a page past the last is empty, through the account and the zone", async () => {
  const name = unique("page");
  for (const suffix of ["-a", "-b", "-c"]) {
    await makeApplication("page", { name: name + suffix });
  }
  await eachList(async (list) => {
    const pages = [];
    for (const page of [1, 2, 3, 4]) {
      const { result, result_info } = await list({ name, per_page: 1, page });
      pages.push(...result.map((app) => app.id));
      expect(result_info).toEqual({
        page,
        per_page: 1,
        count: page < 4 ? 1 : 0,
        total_count: 3,
        total_pages: 3,
      });
    }
    expect(new Set(pages).size).toBe(3);
    expect((await list({ name })).result_info.per_page).toBe(1000);
    expect((await list({ name, per_page: 1000 })).result).toHaveLength(3);
    for (const query of [{ per_page: 0 }, { per_page: 1001 }, { page: 0 }]) {
      const refused = list(query);
      await expect(refused).rejects.toBeInstanceOf(CloudflareInvalidInputError);
      expect(await refusal(refused)).toEqual({
        status: 400,
        code: 12091,
        message: "invalid_url_parameter_value",
        chain: [],
      });
    }
  });
});
