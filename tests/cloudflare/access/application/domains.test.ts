import { afterAll, expect, test } from "vitest";
import {
  access,
  account_id,
  bothRoutes,
  cleanUp,
  hostname,
  invalid,
  makeApplication,
  makeWorker,
  raw,
  refusal,
  unique,
  zoneName,
} from "../helpers.ts";

afterAll(cleanUp);

type Input = Omit<
  Parameters<typeof access.createApplication>[0],
  "account_id" | "name" | "type"
>;

const refused = (input: Input) =>
  refusal(
    access.createApplication({
      account_id,
      name: unique("refused"),
      type: "self_hosted",
      ...input,
    }),
  );

test("domain, self_hosted_domains and destinations describe the same hostnames, whichever of them is sent", async () => {
  const [a, b] = [hostname("a"), hostname("b")];
  const destinations = [a, b].map((uri) => ({ type: "public" as const, uri }));
  const all = { domain: a, self_hosted_domains: [a, b], destinations };
  const app = await makeApplication("derive", { destinations });
  expect(app).toMatchObject(all);
  const at = {
    account_id,
    app_id: app.id,
    name: app.name,
    type: "self_hosted",
  } as const;
  expect(
    await access.updateApplication({ ...at, self_hosted_domains: [a, b] }),
  ).toMatchObject(all);
  expect(
    await access.updateApplication({ ...at, domain: b, destinations }),
  ).toMatchObject({ ...all, domain: b });
  expect(await access.updateApplication({ ...at, domain: b })).toMatchObject({
    domain: b,
    self_hosted_domains: [b],
    destinations: [destinations[1]],
  });
  // destinations wins over self_hosted_domains.
  expect(
    await access.updateApplication({
      ...at,
      destinations: [destinations[0]!],
      self_hosted_domains: [b],
    }),
  ).toMatchObject({ domain: a, self_hosted_domains: [a] });
});

test("a domain that is not one of the destinations is refused, and an application without a domain or a destination too", async () => {
  const mismatch = invalid("domain not included in destinations");
  const uri = hostname("conflict");
  expect(
    await refused({
      domain: hostname("conflict"),
      destinations: [{ type: "public", uri }],
    }),
  ).toEqual(mismatch);
  expect(
    await refused({
      domain: hostname("conflict"),
      self_hosted_domains: [uri],
    }),
  ).toEqual(mismatch);
  const empty = invalid("domain or destinations must be set");
  expect(await refused({})).toEqual(empty);
  expect(await refused({ destinations: [] })).toEqual(empty);
  expect(
    await refused({ destinations: [{ type: "odd" as never, uri }] }),
  ).toEqual(invalid("invalid domain type 'odd'"));
});

test("a path, a wildcard, a scheme, a trailing slash and a query string are stored as sent", async () => {
  const name = unique("forms");
  for (const domain of [
    `${name}.${zoneName}/a/b`,
    `${name}.${zoneName}/a*`,
    `*.${name}.${zoneName}`,
    `https://${hostname("forms")}`,
    `${hostname("forms")}/`,
    `${hostname("forms")}/x?y=1`,
  ]) {
    const app = await makeApplication("forms", { domain });
    expect(app).toMatchObject({
      domain,
      self_hosted_domains: [domain],
      destinations: [{ type: "public", uri: domain }],
    });
  }
});

test("a hostname outside the account's zones, with a port, in capitals or with two wildcards in a label is refused", async () => {
  const outside = invalid("domain does not belong to zone");
  for (const domain of [
    "bp-acc.example.com",
    "bp-acc.example.workers.dev",
    `${hostname("refused")}:8443`,
    hostname("refused").toUpperCase(),
  ]) {
    expect(await refused({ domain }), domain).toEqual(outside);
  }
  expect(await refused({ domain: `*a*.${zoneName}` })).toEqual(
    invalid("too many wildcards in a single domain segment. max 1"),
  );
});

test("a hostname and path belong to one application: a create for a taken one is refused with 409, code 11010, and a PUT with 409, code 12132, through the account and the zone, and other paths of the hostname are free", async () => {
  const domain = hostname("taken");
  const app = await makeApplication("taken", { domain });
  const path = await makeApplication("taken", { domain: `${domain}/a` });
  await makeApplication("taken", { domain: `${domain}/*` });
  for (const [, route] of bothRoutes) {
    const request = {
      ...route.scope,
      name: unique("changed"),
      type: "self_hosted",
    };
    for (const taken of [domain, `${domain}/a`]) {
      expect(
        await refusal(route.create({ ...request, domain: taken })),
      ).toMatchObject({
        status: 409,
        code: 11010,
        message: "application_already_exists",
      });
    }
    // Also in a PUT, which then changes nothing.
    expect(
      await refusal(route.update({ ...request, app_id: path.id, domain })),
    ).toMatchObject({
      status: 409,
      code: 12132,
      message: "conflict: destination belongs to another application",
    });
    for (const before of [app, path]) {
      expect(await route.get({ ...route.scope, app_id: before.id })).toEqual(
        before,
      );
    }
  }
});

test("a destination listed twice is kept once", async () => {
  const uri = hostname("repeat");
  const app = await makeApplication("repeat", {
    destinations: [
      { type: "public", uri },
      { type: "public", uri },
    ],
  });
  expect(app.destinations).toEqual([{ type: "public", uri }]);
});

test("private destinations take a range, port range, protocol and virtual network, or a hostname, and the application has no domain", async () => {
  const networks: { id: string }[] = await raw(
    "GET /accounts/{account_id}/teamnet/virtual_networks",
  );
  const destinations = [
    {
      type: "private" as const,
      cidr: "10.8.0.0/24",
      vnet_id: networks[0]!.id,
    },
    {
      type: "private" as const,
      cidr: "10.9.0.0/24",
      port_range: "8000-8100",
      l4_protocol: "tcp" as const,
    },
    { type: "private" as const, hostname: "bp.internal" },
  ];
  const app = await makeApplication("private", { destinations });
  expect(app.destinations).toEqual(destinations);
  expect(app).not.toHaveProperty("domain");
  expect(app).not.toHaveProperty("self_hosted_domains");
});

test("a Worker destination takes the tag of a Worker and is refused for one that does not exist", async () => {
  expect(
    await refused({ destinations: [{ type: "worker", worker_id: "bp-none" }] }),
  ).toEqual(invalid('worker_id "bp-none" is invalid'));
  const worker_id = await makeWorker();
  for (const type of ["worker", "preview_worker"] as const) {
    const destinations = [{ type, worker_id }];
    const app = await makeApplication("worker", { destinations });
    expect(app.destinations).toEqual(destinations);
    expect(app).not.toHaveProperty("domain");
  }
});

test("an override of a destination is returned as sent", async () => {
  const destinations = [
    {
      type: "public" as const,
      uri: hostname("override"),
      overrides: [{ path_pattern: "/open", behavior: "public" as const }],
    },
  ];
  const app = await makeApplication("override", { destinations });
  expect(app.destinations).toEqual(destinations);
  expect(await access.getApplication({ account_id, app_id: app.id })).toEqual(
    app,
  );
});
