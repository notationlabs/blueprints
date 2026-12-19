import { randomBytes } from "node:crypto";
import {
  DNS,
  type CreateRecordInput,
} from "../../../blueprints/cloudflare/dns.ts";
import { CloudflareError } from "../../../blueprints/cloudflare/transport.ts";
import { failure } from "../helpers.ts";
import { owned } from "../owned.ts";

export { accountId, failure, settle } from "../helpers.ts";

export const dns = new DNS();
export const zone_id = process.env.CLOUDFLARE_TEST_ZONE_ID!;
export const zoneName = process.env.CLOUDFLARE_TEST_ZONE_NAME!;

// Every record that a test file makes is below this name.
export const run = `bp-dns-${randomBytes(4).toString("hex")}`;
let count = 0;
export const name = (label: string) => `${label}.${++count}.${run}.${zoneName}`;

type Input = Omit<CreateRecordInput, "zone_id">;
export const create = (body: Input) => dns.createRecord({ zone_id, ...body });
export const a = (at: string, rest: Partial<Input> = {}) =>
  create({ type: "A", name: at, content: "192.0.2.1", ...rest } as Input);
export const get = (dns_record_id: string) =>
  dns.getRecord({ zone_id, dns_record_id });
/** The records whose whole name is `exact`. */
export const at = async (exact: string) =>
  (await dns.listRecords({ zone_id, name: { exact } })).result;
export const below = async (contains: string) =>
  (await dns.listRecords({ zone_id, name: { contains }, per_page: 1000 }))
    .result;

/** The status, code and kind of the error of a create that must be refused. */
export async function refusal(body: object) {
  const error = await failure(create(body as Input));
  return [error.status, error.code, error.matched?.kind];
}

// A name outside the zone, such as `x.{run}.example.com`, is stored below it.
const isOwn = (recordName: string) =>
  recordName.endsWith(`.${zoneName}`) && recordName.split(".").includes(run);
const mine = async () => owned(await below(run), isOwn);

/** Deletes the records of this file, and fails when one is left. */
export async function cleanUp() {
  for (const { id } of await mine())
    await dns
      .deleteRecord({ zone_id, dns_record_id: id! })
      .catch((error: unknown) => {
        if (!(error instanceof CloudflareError) || error.status !== 404)
          throw error;
      });
  const left = await mine();
  if (left.length) throw new Error(`${left.map((r) => r.name)} are left`);
}
