import { afterAll, expect, test } from "vitest";
import { attach, cleanUp, hostname, read } from "../custom-domain/setup.ts";
import {
  bucketCall,
  deleteObjects,
  makeBucket,
  putObject,
  settle,
} from "../helpers.ts";
import { pause } from "../rules-helpers.ts";

const before = "https://a.example.com";
const after = "https://b.example.com";
let bucket: string | undefined;
afterAll(async () => {
  if (bucket) await settle(deleteObjects(bucket, ["a.png"]));
  await cleanUp();
}, 120_000);

const allow = (origin: string) =>
  bucketCall("PUT", bucket!, "/cors", {
    body: { rules: [{ allowed: { methods: ["GET"], origins: [origin] } }] },
  });

test(
  "a cached response keeps the headers of the earlier policy",
  { timeout: 900_000 },
  async () => {
    bucket = await makeBucket("cors-cache");
    const domain = hostname(bucket);
    await attach(bucket, domain);
    await expect
      .poll(async () => (await read(bucket!, domain)).status, {
        timeout: 420_000,
        interval: 5_000,
      })
      .toEqual({ ownership: "active", ssl: "active" });
    await putObject(bucket, "a.png");
    await allow(before);

    const get = async (query: string, origin: string) => {
      const response = await fetch(`https://${domain}/a.png${query}`, {
        headers: { Origin: origin },
      });
      await response.arrayBuffer();
      return {
        status: response.status,
        cache: response.headers.get("cf-cache-status"),
        allowed: response.headers.get("access-control-allow-origin"),
      };
    };
    // Each request has its own query, so that none is answered by the cache.
    let request = 0;
    const uncached = async (origin: string) =>
      (await get(`?${request++}`, origin)).allowed;
    const applied = async (origin: string) => {
      await expect
        .poll(() => uncached(origin), { timeout: 120_000, interval: 3_000 })
        .toBe(origin);
      // The documented propagation time, for every server to have the policy.
      await pause(30_000);
    };

    await applied(before);
    await expect
      .poll(() => get("", before), { timeout: 120_000, interval: 5_000 })
      .toEqual({ status: 200, cache: "HIT", allowed: before });

    await allow(after);
    await applied(after);
    expect(await uncached(before)).toBeNull();
    expect(await get("", before)).toEqual({
      status: 200,
      cache: "HIT",
      allowed: before,
    });
  },
);
