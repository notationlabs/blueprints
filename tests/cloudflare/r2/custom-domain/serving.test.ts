import { connect } from "node:http2";
import { afterAll, expect, test } from "vitest";
import { call } from "../../../../blueprints/cloudflare/transport.ts";
import { bucketCall, deleteObjects, putObject, settle } from "../helpers.ts";
import {
  attach,
  cleanUp,
  domainCall,
  hostname,
  makeDomainBucket,
  read,
  zoneId,
} from "./setup.ts";

let bucket: string;
const managed = (enabled: boolean) =>
  bucketCall<{ domain: string }>("PUT", bucket, "/domains/managed", {
    body: { enabled },
  });

afterAll(async () => {
  if (bucket) {
    await settle(managed(false));
    await settle(deleteObjects(bucket, ["a.txt"]));
  }
  await cleanUp();
}, 120_000);

// Each request has its own query, so that none is answered by the cache.
let request = 0;
const get = async (url: string) => {
  const response = await fetch(`${url}?${request++}`, { redirect: "manual" });
  await response.arrayBuffer();
  return response.status;
};
const http2Status = (origin: string, path: string) =>
  new Promise<number>((done, fail) => {
    const session = connect(origin);
    session.on("error", fail);
    const stream = session.request({ ":path": path });
    stream.on("response", (headers) => {
      done(headers[":status"]!);
      session.close();
    });
    stream.on("error", fail);
    stream.resume();
  });
const eventually = (url: string) =>
  expect.poll(() => get(url), { timeout: 120_000, interval: 3_000 });

test(
  "a domain serves objects over HTTP/2 but no listing, follows the zone's HTTPS redirect, and is switched independently of the bucket's other domains",
  { timeout: 600_000 },
  async () => {
    bucket = await makeDomainBucket();
    const [first, second] = [hostname(bucket, "a"), hostname(bucket, "b")];
    await attach(bucket, first);
    await attach(bucket, second);
    for (const domain of [first, second]) {
      await expect
        .poll(async () => (await read(bucket, domain)).status, {
          timeout: 420_000,
          interval: 5_000,
        })
        .toEqual({ ownership: "active", ssl: "active" });
    }
    await putObject(bucket, "a.txt");
    await eventually(`https://${first}/a.txt`).toBe(200);
    await eventually(`https://${second}/a.txt`).toBe(200);

    expect(await get(`https://${first}/`)).toBe(404);
    // The zone redirects plain HTTP because this setting of it is on.
    const setting = await call<{ result: { value: string } }>(
      "GET /zones/{zone_id}/settings/{setting_id}",
      { path: { zone_id: zoneId, setting_id: "always_use_https" } },
    );
    expect(setting.result.value).toBe("on");
    expect(await get(`http://${first}/a.txt`)).toBe(301);
    expect(await http2Status(`https://${first}`, `/a.txt?h2`)).toBe(200);

    const dev = `https://${(await managed(true)).result.domain}/a.txt`;
    await eventually(dev).toBe(200);

    await domainCall("PUT", bucket, first, { body: { enabled: false } });
    await eventually(`https://${first}/a.txt`).toBe(401);
    expect(await get(`https://${second}/a.txt`)).toBe(200);
    expect(await get(dev)).toBe(200);

    await managed(false);
    await eventually(dev).toBe(401);
    expect(await get(`https://${second}/a.txt`)).toBe(200);
  },
);
