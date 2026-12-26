import { afterAll, expect, test } from "vitest";
import {
  attach,
  cleanUp,
  domainCall,
  hostname,
  read,
} from "../custom-domain/setup.ts";
import {
  bucketCall,
  deleteObjects,
  makeBucket,
  putObject,
  settle,
} from "../helpers.ts";

let bucket: string | undefined;
afterAll(async () => {
  if (bucket) await settle(deleteObjects(bucket, ["a.txt"]));
  await cleanUp();
}, 120_000);

const status = async (url: string) => {
  const response = await fetch(url);
  await response.arrayBuffer();
  return response.status;
};
const serves = (url: string, expected: number) =>
  expect
    .poll(() => status(url), { timeout: 300_000, interval: 3_000 })
    .toBe(expected);

test(
  "the managed domain and a custom domain are enabled separately",
  { timeout: 900_000 },
  async () => {
    bucket = await makeBucket("md-custom");
    await putObject(bucket, "a.txt");
    const domain = hostname(bucket);
    await attach(bucket, domain);
    await expect
      .poll(async () => (await read(bucket!, domain)).status, {
        timeout: 420_000,
        interval: 5_000,
      })
      .toEqual({ ownership: "active", ssl: "active" });
    const managed = async (enabled: boolean) =>
      (
        await bucketCall<{ domain: string }>(
          "PUT",
          bucket!,
          "/domains/managed",
          { body: { enabled } },
        )
      ).result.domain;
    const publicHost = await managed(false);
    // A query of its own keeps each request out of the cache.
    let request = 0;
    const custom = () => `https://${domain}/a.txt?${request++}`;

    await expect
      .poll(() => status(custom()), { timeout: 300_000, interval: 3_000 })
      .toBe(200);
    expect(await status(`https://${publicHost}/a.txt`)).toBe(401);

    await managed(true);
    await serves(`https://${publicHost}/a.txt`, 200);
    // The root of the domain does not list the bucket.
    await serves(`https://${publicHost}/`, 404);

    await domainCall("PUT", bucket, domain, { body: { enabled: false } });
    await expect
      .poll(() => status(custom()), { timeout: 300_000, interval: 3_000 })
      .not.toBe(200);
    expect(await status(`https://${publicHost}/a.txt`)).toBe(200);
  },
);
