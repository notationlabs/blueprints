import { randomBytes } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import { CloudFront as AwsCloudFront } from "@aws-sdk/client-cloudfront";
import { expect } from "vitest";
import {
  AwsError,
  AwsNetworkError,
  CloudFront,
} from "../../../blueprints/aws/cloudfront/index.ts";

// CloudFront's API is global and served from us-east-1.
export const region = "us-east-1";

// Share the SDK's refreshable credential provider with the generated clients.
export const sdk = new AwsCloudFront({ region });
export const credentials = sdk.config.credentials;
export const cloudfront = new CloudFront({ region, credentials });

// Shared accounts can still throttle requests after the SDK's own retries.
// Other failures may follow a successful write, so don't retry them.
export async function retryThrottled<T>(call: () => Promise<T>): Promise<T> {
  const deadline = Date.now() + 240_000;
  for (let attempt = 0; ; attempt++) {
    try {
      return await call();
    } catch (error) {
      const code =
        error instanceof AwsError
          ? error.code
          : error instanceof Error
            ? error.name
            : undefined;
      if (code !== "Throttling" || Date.now() >= deadline) throw error;
      await sleep(Math.min(1000 * 2 ** attempt, 10000) * (0.5 + Math.random()));
    }
  }
}

export function retryingThrottled<T extends object>(client: T): T {
  return new Proxy(client, {
    get(target, key, receiver) {
      const value = Reflect.get(target, key, receiver);
      if (typeof value !== "function") return value;
      return (...args: unknown[]) =>
        retryThrottled(() => value.apply(target, args));
    },
  });
}

export const retryingCloudfront = retryingThrottled(cloudfront);

// Another run can delete the resource used as the next marker. Restart
// only that scan, and check membership against IDs this test controls.
export async function listedIds(
  maxItems: number,
  staleMarkerCode: string,
  read: (
    Marker: string | undefined,
    MaxItems: number,
  ) => Promise<{
    ids: string[];
    Quantity: number;
    MaxItems: number;
    NextMarker?: string;
  }>,
) {
  for (let attempt = 0; ; attempt++) {
    const seen = new Set<string>();
    let marker: string | undefined;
    try {
      do {
        const page = await read(marker, maxItems);
        expect(page.MaxItems).toBe(maxItems);
        expect(page.Quantity).toBe(page.ids.length);
        expect(page.ids.length).toBeLessThanOrEqual(maxItems);
        for (const id of page.ids) {
          expect(seen.has(id)).toBe(false);
          seen.add(id);
        }
        marker = page.NextMarker;
        if (marker !== undefined) {
          expect(page.ids).toHaveLength(maxItems);
          expect(marker).toBe(page.ids.at(-1));
        }
      } while (marker !== undefined);
      return [...seen];
    } catch (error) {
      if (
        !marker ||
        attempt >= 4 ||
        !(error instanceof AwsError && error.code === staleMarkerCode)
      )
        throw error;
      await sleep(1000);
    }
  }
}

// Delete sequentially to stay within shared rate limits. A failed delete
// must not strand the rest of a quota test's resources.
export async function destroyAll(
  ids: Iterable<string>,
  destroy: (id: string) => Promise<void>,
) {
  const errors: unknown[] = [];
  for (const id of ids) await destroy(id).catch((error) => errors.push(error));
  if (errors.length) throw new AggregateError(errors);
}

export async function deleteIfPresent(call: () => Promise<unknown>) {
  try {
    await retryThrottled(call);
  } catch (error) {
    if (!(error instanceof Error && error.name.startsWith("NoSuch")))
      throw error;
  }
}

export async function failure(
  call: Promise<unknown> | (() => Promise<unknown>),
): Promise<AwsError> {
  try {
    await (typeof call === "function" ? retryThrottled(call) : call);
  } catch (error) {
    if (error instanceof AwsError && !(error instanceof AwsNetworkError))
      return error;
    throw error;
  }
  throw new Error("expected the call to fail, but it succeeded");
}

export function withoutMetadata<T extends object>(response: T): T {
  const { $metadata, ...rest } = response as T & { $metadata?: unknown };
  return rest as T;
}

// A name that no other run uses.
export function name(label: string): string {
  return `bp-${label}-${randomBytes(4).toString("hex")}`;
}
