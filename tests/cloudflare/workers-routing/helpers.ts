import { randomBytes } from "node:crypto";
import { WorkersRouting } from "../../../blueprints/cloudflare/workers-routing.ts";
import {
  call,
  CloudflareError,
} from "../../../blueprints/cloudflare/transport.ts";
import { accountId } from "../helpers.ts";

export { accountId, failure, settle } from "../helpers.ts";

export const routing = new WorkersRouting();
export const account_id = accountId;
export const zoneId = process.env.CLOUDFLARE_TEST_ZONE_ID!;
export const zoneName = process.env.CLOUDFLARE_TEST_ZONE_NAME!;
export const otherZoneId = process.env.CLOUDFLARE_TEST_OTHER_ZONE_ID!;

// Every Worker and host name that a test file makes starts with this prefix.
const run = `bp-wr-${randomBytes(4).toString("hex")}`;
let count = 0;
export const unique = (label: string) => `${run}-${label}-${++count}`;
export const host = (label: string) => `${unique(label)}.${zoneName}`;

const cleanups: (() => Promise<unknown>)[] = [];
export const onCleanup = (cleanup: () => Promise<unknown>) =>
  cleanups.push(cleanup);

const gone = (promise: Promise<unknown>) =>
  promise.catch((error: unknown) => {
    if (!(error instanceof CloudflareError) || error.status !== 404)
      throw error;
  });

export const deleteWorker = (script_name: string) =>
  call(
    "DELETE /accounts/{account_id}/workers/scripts/{script_name}",
    { path: { account_id, script_name } },
    {},
  );

/** Uploads a Worker that answers with its own name, and returns the name. */
export async function makeWorker(label: string) {
  const name = unique(label);
  onCleanup(() => gone(deleteWorker(name)));
  await call(
    "PUT /accounts/{account_id}/workers/scripts/{script_name}",
    {
      path: { account_id, script_name: name },
      part: {
        metadata: { main_module: "m.js", compatibility_date: "2026-12-01" },
        "m.js": new File(
          [`export default{fetch(){return new Response("${name}")}}`],
          "m.js",
          { type: "application/javascript+module" },
        ),
      },
    },
    {},
  );
  return name;
}

export interface DnsRecord {
  id: string;
  type: string;
  name: string;
  content: string;
  proxied: boolean;
  meta: Record<string, unknown>;
}

const records = "/zones/{zone_id}/dns_records";
export const listRecords = async (name: string) =>
  (
    await call(
      `GET ${records}`,
      { path: { zone_id: zoneId }, query: { name } },
      {},
    )
  )?.result as DnsRecord[];
export const createRecord = (body: object) =>
  call(`POST ${records}`, { path: { zone_id: zoneId }, body }, {});
export const changeRecord = (id: string, body: object) =>
  call(`PATCH ${records}/{id}`, { path: { zone_id: zoneId, id }, body }, {});
export const deleteRecord = (id: string) =>
  call(`DELETE ${records}/{id}`, { path: { zone_id: zoneId, id } }, {});

/** Detaches every domain of this run, then runs the cleanups, and fails when something is left. */
export async function cleanUp() {
  const failures: unknown[] = [];
  const attempt = (promise: Promise<unknown>) =>
    gone(promise).catch((error: unknown) => failures.push(error));
  const mine = async () => {
    const own: { id: string; hostname: string }[] = [];
    for (let page = 1; ; page++) {
      const { result } = await routing.listCustomDomains({
        account_id,
        zone_id: zoneId,
        page,
        per_page: 100,
      });
      own.push(...result.filter(({ hostname }) => hostname.startsWith(run)));
      if (!result.length) return own;
    }
  };
  for (const { id } of await mine())
    await attempt(routing.deleteCustomDomain({ account_id, domain_id: id }));
  for (const cleanup of cleanups.splice(0).reverse()) await attempt(cleanup());
  for (const { hostname } of await mine())
    failures.push(new Error(`${hostname} is left`));
  if (failures.length) throw new AggregateError(failures, "cleanup failed");
}
