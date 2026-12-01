import { randomBytes } from "node:crypto";
import { Resolver } from "node:dns/promises";
import { connect } from "node:tls";
import { setTimeout as sleep } from "node:timers/promises";
import { test, expect, afterAll } from "vitest";
import {
  accountId,
  api,
  authoritativeResolver,
  deleteBucketAndDomains,
  domainName,
  makeBucket,
  zoneId,
  zoneName,
} from "./helpers";

const cfApi = "https://api.cloudflare.com/client/v4";
const settingPath = `/zones/${zoneId}/settings/min_tls_version`;
// Every token that this file creates has a name with this prefix.
const tokenPrefix = "bp-perm-";

const buckets: string[] = [];
const createdTokenIds: string[] = [];
// The zone's min_tls_version before the test changed it. It is set only once
// the value has been read, and the zone is changed only after that.
let originalZoneMinTLS: string | undefined;
let zoneToken: string | undefined;
let zoneRaised = false;

async function call(
  method: string,
  path: string,
  token: string = process.env.CLOUDFLARE_API_TOKEN!,
  body?: unknown,
): Promise<{ status: number; body: any }> {
  const response = await fetch(`${cfApi}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: response.status, body: await response.json() };
}

async function readZoneMinTLS(): Promise<string> {
  const res = await call("GET", settingPath);
  if (!res.body.success) {
    throw new Error(`zone setting read failed: ${JSON.stringify(res.body)}`);
  }
  return res.body.result.value;
}

async function setZoneMinTLS(value: string): Promise<boolean> {
  const res = await call("PATCH", settingPath, zoneToken, { value });
  return res.body.success === true && res.body.result?.value === value;
}

async function tokensWithPrefix(): Promise<{ id: string; name: string }[]> {
  const list = await call("GET", `/accounts/${accountId}/tokens?per_page=50`);
  if (!list.body.success) throw new Error(JSON.stringify(list.body.errors));
  return list.body.result.filter((t: { name: string }) =>
    t.name.startsWith(tokenPrefix),
  );
}

// The token in .env can read the zone setting but not change it. This makes
// a token that holds only Zone Settings Write, on this zone only, and expires
// in one hour.
async function createZoneSettingsToken(): Promise<string> {
  const groups = await call(
    "GET",
    `/accounts/${accountId}/tokens/permission_groups`,
  );
  const group = groups.body.result.find(
    (g: { name: string }) => g.name === "Zone Settings Write",
  );
  if (!group) throw new Error("no permission group Zone Settings Write");
  const expires = new Date(Date.now() + 3600_000)
    .toISOString()
    .replace(/\.\d+Z$/, "Z");
  const res = await call("POST", `/accounts/${accountId}/tokens`, undefined, {
    name: `${tokenPrefix}zone-settings-${randomBytes(4).toString("hex")}`,
    expires_on: expires,
    policies: [
      {
        effect: "allow",
        resources: { [`com.cloudflare.api.account.zone.${zoneId}`]: "*" },
        permission_groups: [{ id: group.id }],
      },
    ],
  });
  if (!res.body.success) {
    throw new Error(`token create failed: ${JSON.stringify(res.body.errors)}`);
  }
  createdTokenIds.push(res.body.result.id);
  return res.body.result.value;
}

// Sets the zone back to its original value and reads it back. A new token is
// refused for some seconds after it is created, so this retries for up to
// 2 minutes.
async function restoreZone(): Promise<void> {
  if (!zoneRaised || originalZoneMinTLS === undefined) return;
  const start = Date.now();
  while (Date.now() - start < 120_000) {
    if (
      (await setZoneMinTLS(originalZoneMinTLS)) &&
      (await readZoneMinTLS()) === originalZoneMinTLS
    ) {
      zoneRaised = false;
      console.log(`zone min_tls_version restored to ${originalZoneMinTLS}`);
      return;
    }
    await sleep(2000);
  }
  throw new Error(
    `ZONE NOT RESTORED: min_tls_version of ${zoneName} must be set back to ${originalZoneMinTLS} by hand`,
  );
}

afterAll(async () => {
  try {
    await restoreZone();
  } finally {
    for (const id of createdTokenIds) {
      await call("DELETE", `/accounts/${accountId}/tokens/${id}`);
    }
    for (const name of buckets) {
      await deleteBucketAndDomains(name);
    }
    expect(await tokensWithPrefix()).toEqual([]);
  }
}, 600_000);

type Version = "TLSv1" | "TLSv1.1" | "TLSv1.2" | "TLSv1.3";
const versions: Version[] = ["TLSv1", "TLSv1.1", "TLSv1.2", "TLSv1.3"];

// A handshake either succeeds with the offered version, or fails with the
// error code of the client.
type Handshake = { protocol: string } | { error: string };
type Handshakes = Record<Version, Handshake>;

// The error code when the server answers the ClientHello with a
// protocol_version alert (alert number 70). This is the server's refusal of the
// version. Any other failure, such as a timeout or a reset, is a different code.
const serverRefused = { error: "ERR_SSL_TLSV1_ALERT_PROTOCOL_VERSION" };

const acceptsAll: Handshakes = {
  TLSv1: { protocol: "TLSv1" },
  "TLSv1.1": { protocol: "TLSv1.1" },
  "TLSv1.2": { protocol: "TLSv1.2" },
  "TLSv1.3": { protocol: "TLSv1.3" },
};

const refusesBelow12: Handshakes = {
  TLSv1: serverRefused,
  "TLSv1.1": serverRefused,
  "TLSv1.2": { protocol: "TLSv1.2" },
  "TLSv1.3": { protocol: "TLSv1.3" },
};

// Offers exactly one TLS version to the edge address, with the name as SNI.
// Node's OpenSSL offers TLS 1.0 and 1.1 only with security level 0, so the
// cipher string sets it.
function handshake(
  address: string,
  servername: string,
  version: Version,
): Promise<Handshake> {
  return new Promise((resolve) => {
    const socket = connect({
      host: address,
      port: 443,
      servername,
      minVersion: version,
      maxVersion: version,
      ciphers: "DEFAULT@SECLEVEL=0",
      timeout: 10_000,
    });
    socket.on("secureConnect", () => {
      resolve({ protocol: socket.getProtocol()! });
      socket.end();
    });
    socket.on("timeout", () => {
      resolve({ error: "TIMEOUT" });
      socket.destroy();
    });
    socket.on("error", (error: any) => resolve({ error: error.code }));
  });
}

// The subject alternative names of the certificate that the edge sends for
// the name, over TLS 1.3.
function certificate(address: string, servername: string): Promise<string> {
  return new Promise((resolve) => {
    const socket = connect({
      host: address,
      port: 443,
      servername,
      minVersion: "TLSv1.3",
      timeout: 10_000,
    });
    socket.on("secureConnect", () => {
      resolve(socket.getPeerCertificate().subjectaltname ?? "");
      socket.end();
    });
    socket.on("timeout", () => {
      resolve("TIMEOUT");
      socket.destroy();
    });
    socket.on("error", (error: any) => resolve(error.code));
  });
}

async function handshakes(
  address: string,
  servername: string,
): Promise<Handshakes> {
  const result = {} as Handshakes;
  for (const version of versions) {
    result[version] = await handshake(address, servername, version);
  }
  return result;
}

async function waitFor(
  check: () => Promise<boolean>,
  seconds: number,
): Promise<number> {
  const start = Date.now();
  while (!(await check()) && Date.now() - start < seconds * 1000) {
    await sleep(5000);
  }
  return (Date.now() - start) / 1000;
}

async function resolveAddress(
  resolver: Resolver,
  domain: string,
): Promise<string | undefined> {
  try {
    return (await resolver.resolve4(domain))[0];
  } catch {
    return undefined;
  }
}

test("with the zone's min_tls_version at 1.2, a domain without minTLS still accepts TLS 1.0 and 1.1, whether attached before or after the change, and so does a domain with minTLS 1.0", async () => {
  // 1. Save the zone's value before anything changes it.
  originalZoneMinTLS = await readZoneMinTLS();
  console.log("zone min_tls_version before the test", originalZoneMinTLS);
  expect(originalZoneMinTLS).toBe("1.0");
  zoneToken = await createZoneSettingsToken();

  // 2. Attach a domain without minTLS and a domain with minTLS 1.0, and wait
  //    up to 8 minutes for both to be active.
  const bucket = await makeBucket("cd-tls-zone");
  buckets.push(bucket);
  const unsetDomain = domainName("tls-unset");
  const lowDomain = domainName("tls-low");
  const item = (domain: string) => `/${bucket}/domains/custom/${domain}`;
  for (const body of [
    { domain: unsetDomain, zoneId, enabled: true },
    { domain: lowDomain, zoneId, enabled: true, minTLS: "1.0" },
  ]) {
    const created = await api("POST", `/${bucket}/domains/custom`, { body });
    expect(created.status).toBe(200);
  }
  const activeAfter = await waitFor(async () => {
    for (const domain of [unsetDomain, lowDomain]) {
      const { ssl, ownership } = (await api("GET", item(domain))).body.result
        .status;
      if (ssl !== "active" || ownership !== "active") return false;
    }
    return true;
  }, 480);
  console.log(`both domains active after ${activeAfter}s`);

  // 3. Wait until the edge completes a TLS 1.2 handshake for both names.
  //    All handshakes go to one edge address. The control name is a name in
  //    the zone that has no DNS record and is no R2 domain. The edge serves
  //    it with the zone's certificate and the zone's settings only.
  const resolver = await authoritativeResolver();
  let address: string | undefined;
  const servedAfter = await waitFor(async () => {
    address ??= await resolveAddress(resolver, unsetDomain);
    if (!address) return false;
    for (const domain of [unsetDomain, lowDomain]) {
      if (!("protocol" in (await handshake(address, domain, "TLSv1.2"))))
        return false;
    }
    return true;
  }, 180);
  console.log(`TLS 1.2 handshakes after ${servedAfter}s more`);
  expect(address).toBeDefined();
  const edge = address!;
  const controlDomain = domainName("tls-control");
  const before = {
    unset: await handshakes(edge, unsetDomain),
    low: await handshakes(edge, lowDomain),
    control: await handshakes(edge, controlDomain),
  };
  console.log("zone at 1.0", JSON.stringify(before));
  expect(before).toEqual({
    unset: acceptsAll,
    low: acceptsAll,
    control: acceptsAll,
  });

  try {
    // 4. Raise the zone to 1.2. The new token may be refused for some
    //    seconds after it is created.
    zoneRaised = true;
    const raisedAfter = await waitFor(() => setZoneMinTLS("1.2"), 120);
    expect(await readZoneMinTLS()).toBe("1.2");
    const raisedAt = Date.now();
    console.log(`zone raised to 1.2 after ${raisedAfter}s of retries`);

    // 5. Attach a third domain, without minTLS, while the zone is at 1.2.
    //    If a domain took the zone's value when it was attached, this
    //    domain would refuse TLS 1.0.
    const laterDomain = domainName("tls-later");
    const later = await api("POST", `/${bucket}/domains/custom`, {
      body: { domain: laterDomain, zoneId, enabled: true },
    });
    expect(later.status).toBe(200);

    // 6. Every 5 s, try TLS 1.0 and 1.1 with each name, and note the
    //    certificate that each name gets. The control name must refuse both
    //    within 5 minutes, which shows that the edge has the zone's new
    //    value. The edge answers any name in the zone with the zone's
    //    certificate, also before the third domain is active. So the watch
    //    goes on until the API reports the third domain active, then for
    //    90 s more, and at least 2 minutes after the control's refusal. It
    //    stops after 8 minutes.
    const names: [string, string][] = [
      ["control", controlDomain],
      ["unset", unsetDomain],
      ["low", lowDomain],
      ["later", laterDomain],
    ];
    type Sample = {
      at: number;
      results: Record<string, string>;
      certs: Record<string, string>;
    };
    const samples: Sample[] = [];
    let controlRefusedAt: number | undefined;
    let laterActiveAt: number | undefined;
    const sample = async () => {
      const at = (Date.now() - raisedAt) / 1000;
      const results: Record<string, string> = {};
      const certs: Record<string, string> = {};
      for (const [label, domain] of names) {
        const tls10 = await handshake(edge, domain, "TLSv1");
        const tls11 = await handshake(edge, domain, "TLSv1.1");
        results[label] = [tls10, tls11]
          .map((h) => ("protocol" in h ? h.protocol : h.error))
          .join(",");
        certs[label] = await certificate(edge, domain);
      }
      if (
        controlRefusedAt === undefined &&
        results.control === `${serverRefused.error},${serverRefused.error}`
      ) {
        controlRefusedAt = at;
      }
      if (laterActiveAt === undefined) {
        const { ssl, ownership } = (await api("GET", item(laterDomain))).body
          .result.status;
        if (ssl === "active" && ownership === "active") laterActiveAt = at;
      }
      samples.push({ at, results, certs });
    };
    await waitFor(async () => {
      await sample();
      const at = (Date.now() - raisedAt) / 1000;
      if (controlRefusedAt === undefined) return at > 300;
      return (
        at - controlRefusedAt >= 120 &&
        laterActiveAt !== undefined &&
        at - laterActiveAt >= 90
      );
    }, 480);
    for (const { at, results, certs } of samples) {
      console.log(`${at.toFixed(0)}s`, JSON.stringify({ results, certs }));
    }
    console.log(
      `control refused 1.0 and 1.1 at ${controlRefusedAt}s, third domain active at ${laterActiveAt}s`,
    );
    expect(controlRefusedAt).toBeDefined();
    expect(laterActiveAt).toBeDefined();

    // 7. From the control's first refusal on, the first two domains must
    //    give the same result in every sample. From 30 s after the third
    //    domain is active, it must give the same result in every sample.
    const watched = samples.filter((s) => s.at >= controlRefusedAt!);
    for (const { results } of watched) {
      expect(results.unset).toBe("TLSv1,TLSv1.1");
      expect(results.low).toBe("TLSv1,TLSv1.1");
    }
    const laterWatched = samples.filter((s) => s.at >= laterActiveAt! + 30);
    for (const { results } of laterWatched) {
      expect(results.later).toBe(laterWatched[0].results.later);
    }

    const after = {
      unset: await handshakes(edge, unsetDomain),
      low: await handshakes(edge, lowDomain),
      later: await handshakes(edge, laterDomain),
      control: await handshakes(edge, controlDomain),
    };
    console.log("zone at 1.2", JSON.stringify(after));

    // 8. GET item while the zone is at 1.2.
    const got = {
      unset: (await api("GET", item(unsetDomain))).body.result,
      low: (await api("GET", item(lowDomain))).body.result,
      later: (await api("GET", item(laterDomain))).body.result,
    };
    console.log("GET item", JSON.stringify(got));

    expect(after).toEqual({
      unset: acceptsAll,
      low: acceptsAll,
      later: acceptsAll,
      control: refusesBelow12,
    });
    expect(got.unset).not.toHaveProperty("minTLS");
    expect(got.later).not.toHaveProperty("minTLS");
    expect(got.low.minTLS).toBe("1.0");
  } finally {
    // 9. Set the zone back at once and check that the edge follows.
    await restoreZone();
    const controlBackAfter = await waitFor(
      async () => "protocol" in (await handshake(edge, controlDomain, "TLSv1")),
      300,
    );
    console.log(`control accepts TLS 1.0 again after ${controlBackAfter}s`);
  }
}, 1_800_000);
