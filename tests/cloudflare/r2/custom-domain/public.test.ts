import { afterAll, expect, test } from "vitest";
import { deleteObjects, putObject, settle } from "../helpers.ts";
import {
  attach,
  cleanUp,
  domainCall,
  hostname,
  makeDomainBucket,
  read,
} from "./setup.ts";

let bucket: string;
afterAll(async () => {
  if (bucket) await settle(deleteObjects(bucket, ["a.png", "b.png"]));
  await cleanUp();
}, 120_000);

const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms));

test(
  "a domain becomes active within minutes, and after it is disabled or removed only cached objects are served",
  { timeout: 600_000 },
  async () => {
    bucket = await makeDomainBucket();
    const domain = hostname(bucket);
    await attach(bucket, domain);
    await expect
      .poll(async () => (await read(bucket, domain)).status, {
        timeout: 420_000,
        interval: 5_000,
      })
      .toEqual({ ownership: "active", ssl: "active" });
    await putObject(bucket, "a.png");
    await putObject(bucket, "b.png");

    const get = async (path: string) => {
      const response = await fetch(`https://${domain}/${path}`);
      await response.arrayBuffer();
      return [response.status, response.headers.get("cf-cache-status")];
    };
    await expect
      .poll(() => get("a.png"), { timeout: 120_000, interval: 5_000 })
      .toEqual([200, "HIT"]);

    await domainCall("PUT", bucket, domain, { body: { enabled: false } });
    // Each request has its own query, so that none is answered by the cache.
    let request = 0;
    const uncached = async () => (await get(`b.png?${request++}`))[0];
    await expect
      .poll(uncached, {
        timeout: 90_000,
        interval: 3_000,
      })
      .toBe(401);
    expect(await get("a.png")).toEqual([200, "HIT"]);

    await domainCall("DELETE", bucket, domain);
    await sleep(20_000);
    expect(await uncached()).not.toBe(200);
    expect(await get("a.png")).toEqual([200, "HIT"]);
  },
);
