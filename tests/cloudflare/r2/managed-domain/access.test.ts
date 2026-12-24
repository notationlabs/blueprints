import { afterAll, describe, expect, test } from "vitest";
import {
  call,
  type Envelope,
} from "../../../../blueprints/cloudflare/transport.ts";
import {
  accountId,
  BUCKETS,
  bucketCall,
  bucketName,
  deleteObjects,
  inJurisdiction,
  makeBucket,
  putObject,
  removeBuckets,
  settle,
} from "../helpers.ts";
import { pause, refused } from "../rules-helpers.ts";

interface Managed {
  enabled: boolean;
  bucketId: string;
  domain: string;
}
const suffix = "/domains/managed";
const read = async (name: string, header = {}) =>
  (await bucketCall<Managed>("GET", name, suffix, { header })).result;
const put = async (name: string, body: unknown, header = {}) =>
  (await bucketCall<Managed>("PUT", name, suffix, { body, header })).result;

describe("managed domain", () => {
  let served: string | undefined;
  afterAll(async () => {
    if (served) await deleteObjects(served, ["public.txt"]);
    await removeBuckets();
  });

  test("a new bucket has a disabled domain named after its ID", async () => {
    const name = await makeBucket("md-new");
    const domain = await read(name);
    expect(domain).toEqual({
      enabled: false,
      bucketId: expect.stringMatching(/^[0-9a-f]{32}$/),
      domain: `pub-${domain.bucketId}.r2.dev`,
    });
  });

  test("PUT turns access on and off, and keeps the domain", async () => {
    const name = await makeBucket("md-toggle");
    const before = await read(name);
    for (const enabled of [true, true, false]) {
      expect(await put(name, { enabled })).toEqual({ ...before, enabled });
      expect(await read(name)).toEqual({ ...before, enabled });
    }
  });

  test("PUT without a boolean enabled is refused and changes nothing", async () => {
    const name = await makeBucket("md-invalid");
    await put(name, { enabled: true });
    const message = "The JSON you provided was not well formed.";
    await refused(put(name, {}), 400, 10040, message);
    await refused(put(name, { enabled: "false" }), 400, 10040, message);
    expect((await read(name)).enabled).toBe(true);
  });

  test("a recreated bucket gets a new ID and domain, with access off", async () => {
    const name = await makeBucket("md-again");
    const before = await put(name, { enabled: true });
    await bucketCall("DELETE", name);
    for (let tries = 0; ; tries++) {
      const created = await settle(
        call<Envelope>(`POST ${BUCKETS}`, {
          path: { account_id: accountId },
          body: { name },
        }),
      );
      if (created.ok) break;
      // 10073 says that the name is still blocked.
      if (created.error.code !== "10073" || tries > 40) throw created.error;
      await pause(5000);
    }
    const after = await read(name);
    expect(after.enabled).toBe(false);
    expect(after.bucketId).not.toBe(before.bucketId);
    expect(after.domain).not.toBe(before.domain);
  });

  test("the calls refuse a bucket that doesn't exist", async () => {
    const name = bucketName("md-none");
    await refused(
      read(name),
      404,
      10006,
      "The specified bucket does not exist.",
    );
    await refused(put(name, { enabled: false }), 404, 10006);
  });

  test("the jurisdiction header addresses the bucket", async () => {
    const eu = inJurisdiction("eu");
    const name = await makeBucket("md-eu", "eu");
    expect((await read(name, eu)).enabled).toBe(false);
    await refused(read(name), 404, 10006);
    await refused(put(name, { enabled: true }), 404, 10006);
    expect((await put(name, { enabled: true }, eu)).enabled).toBe(true);
    expect((await read(name, eu)).enabled).toBe(true);
  });

  test("objects are served only while access is enabled", async () => {
    served = await makeBucket("md-served");
    await putObject(served, "public.txt");
    const { domain } = await read(served);
    const url = `https://${domain}/public.txt`;
    const status = async () => {
      const response = await fetch(url);
      await response.arrayBuffer();
      return response.status;
    };
    // Waits for three answers in a row with the status.
    const settled = async (expected: number) => {
      const start = Date.now();
      for (let run = 0; run < 3;) {
        const answer = await status();
        run = answer === expected ? run + 1 : 0;
        if (Date.now() - start > 300_000) throw new Error(`still ${answer}`);
        await pause(2000);
      }
      console.log(`${expected} after ${(Date.now() - start) / 1000} s`);
    };
    expect(await status()).toBe(401);
    await put(served, { enabled: true });
    await settled(200);
    await put(served, { enabled: false });
    await settled(401);
  });
});
