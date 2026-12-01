import { randomBytes } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import Cloudflare from "cloudflare";

export const accountId = process.env.CLOUDFLARE_ACCOUNT_ID!;
export const client = new Cloudflare({
  apiToken: process.env.CLOUDFLARE_API_TOKEN!,
});

const base = `https://api.cloudflare.com/client/v4/accounts/${accountId}/r2/buckets`;

export type Jurisdiction = "default" | "eu" | "us" | "fedramp" | "fedramp-high";

export function bucketName(label: string): string {
  return `bp-${label}-${randomBytes(4).toString("hex")}`;
}

export interface ApiResponse {
  status: number;
  body: {
    success: boolean;
    errors: { code: number; message: string }[];
    result: any;
    result_info?: any;
  };
}

// Calls the R2 REST API without the SDK, so that a test can send headers and
// bodies that the SDK's types don't allow and read the status of a failure.
// `path` is relative to /accounts/{account_id}/r2/buckets. `token` replaces
// the test account's API token.
export async function api(
  method: string,
  path: string,
  options: {
    body?: unknown;
    headers?: Record<string, string>;
    token?: string;
  } = {},
): Promise<ApiResponse> {
  for (;;) {
    const response = await fetch(`${base}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${options.token ?? process.env.CLOUDFLARE_API_TOKEN}`,
        ...(options.body === undefined
          ? {}
          : { "Content-Type": "application/json" }),
        ...options.headers,
      },
      body:
        options.body === undefined ? undefined : JSON.stringify(options.body),
    });
    if (response.status === 429) {
      await sleep(Number(response.headers.get("retry-after") ?? 5) * 1000);
      continue;
    }
    const text = await response.text();
    let body: ApiResponse["body"];
    try {
      body = JSON.parse(text);
    } catch {
      body = { success: false, errors: [], result: text };
    }
    return { status: response.status, body };
  }
}

// Deletes a bucket that a test made. It removes lock rules and objects first,
// so that the delete isn't refused. A bucket that is already gone is ignored.
export async function deleteBucket(
  name: string,
  jurisdiction: Jurisdiction = "default",
): Promise<void> {
  const headers = { "cf-r2-jurisdiction": jurisdiction };
  await api("PUT", `/${name}/lock`, { body: { rules: [] }, headers });
  for (;;) {
    const list = await api("GET", `/${name}/objects`, { headers });
    const objects: { key: string }[] = Array.isArray(list.body.result)
      ? list.body.result
      : [];
    if (objects.length === 0) break;
    for (const { key } of objects) {
      await api("DELETE", `/${name}/objects/${encodeURIComponent(key)}`, {
        headers,
      });
    }
  }
  const res = await api("DELETE", `/${name}`, { headers });
  if (!res.body.success && res.body.errors[0]?.code !== 10006) {
    throw new Error(
      `cleanup of ${name} failed: ${res.status} ${JSON.stringify(res.body.errors)}`,
    );
  }
}
