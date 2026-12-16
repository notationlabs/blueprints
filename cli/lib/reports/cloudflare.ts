import {
  call,
  CloudflareError,
  type CallRequest,
  type Envelope,
} from "../../../blueprints/cloudflare/transport.ts";

// Some GETs download secrets or invoke a service. Probe only known collection reads.
const reads = new Set([
  "GET /accounts/{account_id}/containers/applications",
  "GET /accounts/{account_id}/d1/database",
  "GET /accounts/{account_id}/hyperdrive/configs",
  "GET /accounts/{account_id}/pages/projects",
  "GET /accounts/{account_id}/queues",
  "GET /accounts/{account_id}/r2/buckets",
  "GET /accounts/{account_id}/secrets_store/stores",
  "GET /accounts/{account_id}/storage/kv/namespaces",
  "GET /accounts/{account_id}/tokens",
  "GET /accounts/{account_id}/vectorize/v2/indexes",
  "GET /accounts/{account_id}/workers/workers",
  "GET /zones/{zone_id}/dns_records",
]);

export async function cloudflareAccess(
  operations: string[],
  userToken: boolean,
  env: NodeJS.ProcessEnv = process.env,
  request: (
    operation: string,
    params: CallRequest,
  ) => Promise<Pick<Envelope, "success" | "result"> | undefined> = (
    operation,
    params,
  ) => call(operation, params, { token: env.CLOUDFLARE_API_TOKEN }),
) {
  const account_id = env.CLOUDFLARE_ACCOUNT_ID;
  const zone_id = env.CLOUDFLARE_TEST_ZONE_ID;
  if (!env.CLOUDFLARE_API_TOKEN) throw new Error("Set CLOUDFLARE_API_TOKEN");
  if (!userToken && !account_id)
    throw new Error("Set CLOUDFLARE_ACCOUNT_ID or use --user-token");
  const verify = userToken
    ? "GET /user/tokens/verify"
    : "GET /accounts/{account_id}/tokens/verify";
  const auth = await request(
    verify,
    userToken ? {} : { path: { account_id } },
  ).catch((error: unknown) => {
    const status = error instanceof CloudflareError ? error.status : undefined;
    throw new Error(
      "Cloudflare token verification failed" +
        (status ? " (HTTP " + status + ")" : "") +
        ". Check token type and credentials.",
    );
  });
  if (
    !auth?.success ||
    (auth.result as { status?: string } | null)?.status !== "active"
  )
    throw new Error("Cloudflare token is not active");
  const results = [];
  for (const operation of operations.filter((op) => reads.has(op))) {
    const zone = operation.includes("{zone_id}");
    if (zone ? !zone_id : !account_id) {
      results.push({
        operation,
        status:
          "untested, set " +
          (zone ? "CLOUDFLARE_TEST_ZONE_ID" : "CLOUDFLARE_ACCOUNT_ID"),
      });
      continue;
    }
    try {
      const response = await request(operation, {
        path: zone ? { zone_id } : { account_id },
      });
      results.push({
        operation,
        status: response?.success ? "accessible" : "unconfirmed",
      });
    } catch (error) {
      const code = error instanceof CloudflareError ? error.status : undefined;
      const status = code === 401 || code === 403 ? "denied" : "unconfirmed";
      results.push({
        operation,
        status: status + (code ? " (HTTP " + code + ")" : ""),
      });
    }
  }
  return results;
}
