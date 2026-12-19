import { randomBytes } from "node:crypto";
import { EmailSending } from "../../../blueprints/cloudflare/email-sending.ts";
import {
  call,
  CloudflareError,
} from "../../../blueprints/cloudflare/transport.ts";
import { accountId } from "../helpers.ts";
import { owned } from "../owned.ts";

export { accountId, failure, settle } from "../helpers.ts";

export const email = new EmailSending();
export const account_id = accountId;
export const zone_id = process.env.CLOUDFLARE_TEST_ZONE_ID!;
export const zoneName = process.env.CLOUDFLARE_TEST_ZONE_NAME!;

// Every domain and address that a test file makes starts with this prefix.
export const run = `bp-es-${randomBytes(4).toString("hex")}`;
let count = 0;
export const unique = (label: string) => `${run}-${label}-${++count}`;
export const domain = (label: string) => `${unique(label)}.${zoneName}`;
/** An address at a domain that gets no email. */
export const address = (label: string) => `${unique(label)}@example.com`;

type Suppression = Awaited<
  ReturnType<typeof email.listSuppressions>
>["result"][number];

export interface DnsRecord {
  id: string;
  type: string;
  name: string;
  content: string;
  priority?: number;
  meta: Record<string, unknown>;
}
const records = "/zones/{zone_id}/dns_records";
const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms));
const prefix = /^(_dmarc|cf-bounce\._domainkey|cf-bounce)\./;
const listRecords = async (part: string, isOwn: (name: string) => boolean) => {
  const body = await call(
    `GET ${records}`,
    { path: { zone_id }, query: { "name.contains": part, per_page: 1000 } },
    {},
  );
  return owned(body!.result as DnsRecord[], isOwn);
};
/** The DNS records of this run's sending domains. */
const runRecords = () =>
  listRecords(run, (name) => {
    const base = name.replace(prefix, "");
    return base.startsWith(`${run}-`) && base.endsWith(`.${zoneName}`);
  });
/** The DNS records of one sending domain. Throws when the list has others. */
export const domainRecords = (domainName: string) =>
  listRecords(
    domainName,
    (name) => prefix.test(name) && name.replace(prefix, "") === domainName,
  );
export const deleteRecord = (id: string) =>
  call(`DELETE ${records}/{id}`, { path: { zone_id, id } }, {});

/**
 * Creates a sending domain and waits for its DNS records. A domain that is
 * deleted before they exist leaves locked records in the zone.
 */
export async function makeDomain(label: string, name = domain(label)) {
  const made = await email.createSendingDomain({ zone_id, name });
  await settled(made.name);
  return made;
}
export async function settled(name: string) {
  for (let i = 0; i < 120; i++) {
    if ((await domainRecords(name)).length === 6) return;
    await sleep(1_000);
  }
  throw new Error(`${name} doesn't have its DNS records`);
}

/** Deletes a sending domain, then the DMARC record that the API leaves. */
export async function removeDomain({
  tag,
  name,
}: {
  tag: string;
  name: string;
}) {
  // A domain deleted before its records exist leaves them locked in the zone.
  // A test may have deleted the DMARC record, so this waits for the others.
  const exists = await email
    .getSendingDomain({ zone_id, subdomain_id: tag })
    .then(
      () => true,
      (error: unknown) => {
        if (error instanceof CloudflareError && error.status === 404)
          return false;
        throw error;
      },
    );
  for (let i = 0; exists; i++) {
    const made = await domainRecords(name);
    if (made.filter(({ meta }) => meta.read_only).length >= 5) break;
    if (i === 180)
      throw new Error(
        `${name} (${tag}) is left, because its DNS records didn't appear. Delete it when they have.`,
      );
    await sleep(1_000);
  }
  if (exists) await email.deleteSendingDomain({ zone_id, subdomain_id: tag });
  // Records can appear late, so the name has to stay empty for a while.
  for (let i = 0, empty = 0; i < 30; i++) {
    const left = await domainRecords(name);
    for (const { id, meta } of left)
      if (!meta.read_only) await deleteRecord(id);
    empty = left.length ? 0 : empty + 1;
    if (empty === 3) return;
    await sleep(1_000);
  }
  throw new Error(`${name} has DNS records left`);
}

export async function suppressions() {
  const own: Suppression[] = [];
  let cursor: string | undefined;
  do {
    const { result, result_info } = await email.listSuppressions({
      account_id,
      per_page: 1000,
      cursor,
    });
    own.push(...result.filter((s) => s.email?.startsWith(run)));
    cursor = result_info.next_cursor ?? undefined;
  } while (cursor);
  return own;
}

/** Removes everything that the test file made, and fails when something is left. */
export async function cleanUp() {
  const failures: unknown[] = [];
  const attempt = (step: () => Promise<unknown>) =>
    step().catch((error: unknown) => failures.push(error));
  await attempt(async () => {
    for (const { id } of await suppressions())
      await attempt(() =>
        email.deleteSuppression({ account_id, suppression_id: id }),
      );
  });
  await attempt(async () => {
    for (const made of await email.listSendingDomains({ zone_id }))
      if (made.name.startsWith(run)) await attempt(() => removeDomain(made));
  });
  // A test that deletes its domain leaves the DMARC record.
  await attempt(async () => {
    for (const { id } of await runRecords())
      await attempt(() => deleteRecord(id));
  });
  await attempt(async () => {
    for (const { name } of await runRecords())
      failures.push(new Error(`${name} is left`));
  });
  await attempt(async () => {
    for (const left of await suppressions())
      failures.push(new Error(`${left.email} is left`));
  });
  if (failures.length) throw new AggregateError(failures, "cleanup failed");
}
