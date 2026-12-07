import { randomBytes } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import { test, expect, beforeAll, afterAll } from "vitest";
import { CloudflarePermissionError } from "../../../../blueprints/cloudflare/transport.ts";
import type { ErrorEntry } from "@notation/blueprints-core";
import { findErrorEntry } from "@notation/blueprints-core/internal";
import { expectError } from "../../../helpers.ts";
import { R2 } from "../../../../blueprints/cloudflare/r2.ts";
import {
  accountId,
  authoritativeResolver,
  bucketName,
  deleteBucketAndDomains,
  domainName,
  failure,
  lookup,
  makeBucket,
  ok,
  pollUntil,
  r2,
  settle,
  zoneId,
} from "./helpers";

const tokensApi = `https://api.cloudflare.com/client/v4/accounts/${accountId}/tokens`;
// Every token that this file creates has a name with this prefix.
const tokenPrefix = "bp-perm-";
const createdTokenIds: string[] = [];
const buckets: string[] = [];

async function tokensCall(method: string, path: string, body?: unknown) {
  const response = await fetch(`${tokensApi}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}`,
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return (await response.json()) as {
    success: boolean;
    errors: unknown[];
    result: any;
  };
}

async function tokensWithPrefix(): Promise<{ id: string; name: string }[]> {
  const list = await tokensCall("GET", "?per_page=50");
  if (!list.success) throw new Error(JSON.stringify(list.errors));
  return list.result.filter((t: { name: string }) =>
    t.name.startsWith(tokenPrefix),
  );
}

let groupIds: Map<string, string>;

// Creates an account token that holds only the named permission groups, on
// this account only, and expires in one hour. Returns the token's secret.
async function createToken(label: string, groups: string[]): Promise<string> {
  const expires = new Date(Date.now() + 3600_000)
    .toISOString()
    .replace(/\.\d+Z$/, "Z");
  const res = await tokensCall("POST", "", {
    name: `${tokenPrefix}${label}-${randomBytes(4).toString("hex")}`,
    expires_on: expires,
    policies: [
      {
        effect: "allow",
        resources: { [`com.cloudflare.api.account.${accountId}`]: "*" },
        permission_groups: groups.map((name) => {
          const id = groupIds.get(name);
          if (!id) throw new Error(`no permission group named ${name}`);
          return { id };
        }),
      },
    ],
  });
  if (!res.success) {
    throw new Error(`token create failed: ${JSON.stringify(res.errors)}`);
  }
  createdTokenIds.push(res.result.id);
  return res.result.value;
}

// A new token is refused for some seconds after it is created. This calls
// `works` every 2 s until it returns true, for up to 2 minutes.
async function waitUntilValid(works: () => Promise<boolean>): Promise<void> {
  const start = Date.now();
  while (!(await works())) {
    if (Date.now() - start > 120_000) {
      throw new Error("the new token did not become valid in 2 minutes");
    }
    await sleep(2000);
  }
}

async function kvNamespacesListed(token: string): Promise<boolean> {
  const response = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}/storage/kv/namespaces`,
    { headers: { Authorization: `Bearer ${token}` } },
  );
  return response.status === 200;
}

let writeToken: string;
let readToken: string;
let metadataReadToken: string;
let noR2Token: string;

beforeAll(async () => {
  const groups = await tokensCall("GET", "/permission_groups");
  if (!groups.success) throw new Error(JSON.stringify(groups.errors));
  groupIds = new Map(
    groups.result.map((g: { id: string; name: string }) => [g.name, g.id]),
  );

  writeToken = await createToken("r2-write", ["Workers R2 Storage Write"]);
  readToken = await createToken("r2-read", ["Workers R2 Storage Read"]);
  metadataReadToken = await createToken("r2-meta-read", [
    "Workers R2 Storage Metadata Read",
  ]);
  // A token needs at least one permission. This one holds a permission that
  // has nothing to do with R2, so that the test can tell when it is valid.
  noR2Token = await createToken("kv-read", ["Workers KV Storage Read"]);

  // The tokens are valid once they can make a call that they are allowed.
  const probe = await makeBucket("cd-perm");
  buckets.push(probe);
  const listed = (token: string) => async () =>
    (
      await settle(
        new R2({ token }).listCustomDomains({
          account_id: accountId,
          bucket_name: probe,
        }),
      )
    ).ok;
  await waitUntilValid(listed(writeToken));
  await waitUntilValid(listed(readToken));
  await waitUntilValid(listed(metadataReadToken));
  await waitUntilValid(() => kvNamespacesListed(noR2Token));
});

afterAll(async () => {
  try {
    for (const name of buckets) {
      await deleteBucketAndDomains(name);
    }
  } finally {
    for (const id of createdTokenIds) {
      await tokensCall("DELETE", `/${id}`);
    }
    expect(await tokensWithPrefix()).toEqual([]);
  }
});

const on = (bucket_name: string) => ({ account_id: accountId, bucket_name });

// The certificate status of a new domain changes between two reads, so the
// tests compare the GET item without it.
function withoutStatus(body: { result: Record<string, unknown> }) {
  const { status: _, ...result } = body.result;
  return { ...body, result };
}

const denied = {
  kind: "permission",
  code: "10000",
  status: 403,
  message: "Authentication error",
  callMayHaveApplied: false,
};

test("with only Workers R2 Storage Write, every call succeeds; the attach adds the DNS record, the certificate becomes active, and the DELETE removes the DNS record", async () => {
  const client = new R2({ token: writeToken });
  const resolver = await authoritativeResolver();
  const bucket = await makeBucket("cd-perm");
  buckets.push(bucket);
  const domain = domainName("perm-w");
  expect((await lookup(resolver, domain)).state).toBe("NXDOMAIN");

  expect(
    await client.createCustomDomain({
      ...on(bucket),
      domain,
      zoneId,
      enabled: true,
    }),
  ).toEqual(ok({ domain, enabled: true, zoneId }));

  const list = await client.listCustomDomains(on(bucket));
  expect(list.result.domains.map((d) => d.domain)).toEqual([domain]);

  const put = await client.updateCustomDomain({
    ...on(bucket),
    domain,
    minTLS: "1.2",
  });
  expect(put.result).toMatchObject({ domain, minTLS: "1.2" });

  const added = await pollUntil(
    resolver,
    domain,
    (l) => l.state === "records",
    180,
  );
  expect(added.last.state).toBe("records");

  // The certificate is issued after the attach. The GET item shows its state.
  const start = Date.now();
  let item = await client.getCustomDomain({ ...on(bucket), domain });
  while (
    (item.result.status.ssl !== "active" ||
      item.result.status.ownership !== "active") &&
    Date.now() - start < 420_000
  ) {
    await sleep(5000);
    item = await client.getCustomDomain({ ...on(bucket), domain });
  }
  console.log(
    `GET item after ${(Date.now() - start) / 1000}s`,
    JSON.stringify(item.result),
  );
  expect(item.result).toMatchObject({
    domain,
    enabled: true,
    minTLS: "1.2",
    zoneId,
    status: { ssl: "active", ownership: "active" },
  });

  expect(await client.deleteCustomDomain({ ...on(bucket), domain })).toEqual(
    ok({ domain }),
  );
  const removed = await pollUntil(
    resolver,
    domain,
    (l) => l.state !== "records",
    180,
  );
  expect(removed.last.state).toBe("NXDOMAIN");
  expect(await client.listCustomDomains(on(bucket))).toEqual(
    ok({ domains: [] }),
  );
});

// Attaches a domain with the full token, then checks that `token` can read it
// and is refused on every write, and that the writes changed nothing.
async function readsOnly(token: string, label: string) {
  const client = new R2({ token });
  const bucket = await makeBucket("cd-perm");
  buckets.push(bucket);
  const domain = domainName(label);
  await r2.createCustomDomain({ ...on(bucket), domain, zoneId, enabled: true });
  const before = await r2.getCustomDomain({ ...on(bucket), domain });

  expect(
    withoutStatus(await client.getCustomDomain({ ...on(bucket), domain })),
  ).toEqual(withoutStatus(before));
  const list = await client.listCustomDomains(on(bucket));
  expect(list.result.domains.map((d) => d.domain)).toEqual([domain]);

  const other = domainName(`${label}2`);
  expectError(
    await failure(
      client.createCustomDomain({
        ...on(bucket),
        domain: other,
        zoneId,
        enabled: true,
      }),
    ),
    CloudflarePermissionError,
    denied,
  );
  expectError(
    await failure(
      client.updateCustomDomain({ ...on(bucket), domain, enabled: false }),
    ),
    CloudflarePermissionError,
    denied,
  );
  expectError(
    await failure(client.deleteCustomDomain({ ...on(bucket), domain })),
    CloudflarePermissionError,
    denied,
  );

  const after = await r2.listCustomDomains(on(bucket));
  expect(after.result.domains.map((d) => d.domain)).toEqual([domain]);
  expect(
    (await r2.getCustomDomain({ ...on(bucket), domain })).result.enabled,
  ).toBe(true);
  await r2.deleteCustomDomain({ ...on(bucket), domain });
}

test("with only Workers R2 Storage Read, GET list and GET item succeed, and POST, PUT and DELETE are refused with 403 and code 10000 and change nothing", async () => {
  await readsOnly(readToken, "perm-r");
});

test("with only Workers R2 Storage Metadata Read, GET list and GET item succeed, and POST, PUT and DELETE are refused with 403 and code 10000 and change nothing", async () => {
  await readsOnly(metadataReadToken, "perm-m");
});

test("without an R2 permission, every call is refused with 403 and code 10000, also on a domain or a bucket that doesn't exist", async () => {
  const client = new R2({ token: noR2Token });
  const bucket = await makeBucket("cd-perm");
  buckets.push(bucket);
  const domain = domainName("perm-n");
  await r2.createCustomDomain({ ...on(bucket), domain, zoneId, enabled: true });

  const missingDomain = domainName("perm-missing");
  const missingBucket = bucketName("cd-perm-missing");
  const targets = [
    { bucket, domain },
    { bucket, domain: missingDomain },
    { bucket: missingBucket, domain: missingDomain },
  ];
  for (const t of targets) {
    const item = { ...on(t.bucket), domain: t.domain };
    const calls: [string, () => Promise<unknown>][] = [
      [
        "POST",
        () =>
          client.createCustomDomain({
            ...on(t.bucket),
            domain: domainName("perm-n2"),
            zoneId,
            enabled: true,
          }),
      ],
      ["GET list", () => client.listCustomDomains(on(t.bucket))],
      ["GET item", () => client.getCustomDomain(item)],
      ["PUT", () => client.updateCustomDomain({ ...item, enabled: false })],
      ["DELETE", () => client.deleteCustomDomain(item)],
    ];
    for (const [method, send] of calls) {
      // The call and target are in the compared value, so that a failure
      // names them.
      const error = await failure(send());
      expect({
        method,
        target: t,
        class: error.constructor,
        res: findErrorEntry([denied as ErrorEntry], error),
      }).toEqual({
        method,
        target: t,
        class: CloudflarePermissionError,
        res: denied,
      });
    }
  }

  // With the account's full token, the same reads tell the cases apart.
  expect(
    (
      await failure(
        r2.getCustomDomain({ ...on(bucket), domain: missingDomain }),
      )
    ).status,
  ).toBe(404);
  expect(
    (
      await failure(
        r2.getCustomDomain({ ...on(missingBucket), domain: missingDomain }),
      )
    ).status,
  ).toBe(404);

  const after = await r2.listCustomDomains(on(bucket));
  expect(after.result.domains.map((d) => d.domain)).toEqual([domain]);
  expect(
    (await r2.getCustomDomain({ ...on(bucket), domain })).result.enabled,
  ).toBe(true);
  await r2.deleteCustomDomain({ ...on(bucket), domain });
});
