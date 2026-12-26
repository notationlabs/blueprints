import { call } from "../../../../blueprints/cloudflare/transport.ts";
import {
  accountId,
  deleteObjects,
  makeBucket,
  removeBuckets,
  settle,
} from "../helpers.ts";

const CATALOGS = "/accounts/{account_id}/basin-catalog";
const CATALOG = `${CATALOGS}/{bucket_name}`;

export const token = process.env.CLOUDFLARE_API_TOKEN!;

export interface Maintenance {
  interval: string;
  compaction: { state: string; target_size_mb: string };
  snapshot_expiration: {
    state: string;
    min_snapshots_to_keep: number;
    max_snapshot_age: string;
  };
}

export interface Catalog {
  id: string;
  name: string;
  bucket: string;
  status: string;
  jurisdiction: string;
  catalog_uri: string;
  maintenance_config: Maintenance;
  credential_status?: string;
}

interface Request {
  body?: unknown;
  query?: Record<string, string | boolean>;
}

export function catalogCall<Result = unknown>(
  method: string,
  bucket_name: string,
  suffix = "",
  { body, query }: Request = {},
) {
  return call<{ result: Result }>(`${method} ${CATALOG}${suffix}`, {
    path: { account_id: accountId, bucket_name },
    body,
    query,
  });
}

// The names that `cleanUp` deletes catalogs of.
const catalogs = new Set<string>();

export const enable = (bucket: string, body?: unknown) => {
  // A request that should be refused may succeed, so it is recorded too.
  catalogs.add(bucket);
  return catalogCall<{ id: string; name: string; catalog_uri: string }>(
    "POST",
    bucket,
    "/enable",
    { body },
  );
};
export const disable = (bucket: string) =>
  catalogCall("POST", bucket, "/disable");
export const deleteCatalog = (bucket: string, query?: Request["query"]) =>
  catalogCall("POST", bucket, "/delete", { query });
export const readCatalog = async (bucket: string) =>
  (await catalogCall<Catalog>("GET", bucket)).result;

export const listCatalogs = async () =>
  (
    await call<{ result: { warehouses: Catalog[] } }>(`GET ${CATALOGS}`, {
      path: { account_id: accountId },
    })
  ).result.warehouses;

const objects: { bucket: string; key: string }[] = [];

export async function makeCatalogBucket() {
  return makeBucket("catalog");
}

export const trackObject = (bucket: string, key: string) =>
  objects.push({ bucket, key });

/** Makes a namespace in an enabled catalog through its Iceberg REST API. */
export async function makeNamespace(bucket: string, namespace: string) {
  const { name, catalog_uri } = await readCatalog(bucket);
  const headers = {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };
  const config = await fetch(`${catalog_uri}/v1/config?warehouse=${name}`, {
    headers,
  });
  const { overrides } = (await config.json()) as {
    overrides: { prefix: string };
  };
  const made = await fetch(`${catalog_uri}/v1/${overrides.prefix}/namespaces`, {
    method: "POST",
    headers,
    body: JSON.stringify({ namespace: [namespace] }),
  });
  if (!made.ok) throw new Error(`no namespace: ${await made.text()}`);
}

// A catalog outlives its bucket, so each one is deleted first. Throws with the
// names of the catalogs that remain.
export async function cleanUp() {
  const left: string[] = [];
  for (const bucket of catalogs) {
    const deleted = await settle(deleteCatalog(bucket, { force: true }));
    // 40401 is a bucket without a catalog.
    if (!deleted.ok && deleted.error.code !== "40401") {
      left.push(`${bucket}: ${deleted.error.message}`);
    }
  }
  catalogs.clear();
  for (const { bucket, key } of objects.splice(0)) {
    await settle(deleteObjects(bucket, [key]));
  }
  await removeBuckets();
  if (left.length > 0) throw new Error(`catalogs left: ${left.join("; ")}`);
}
