import { setTimeout as sleep } from "node:timers/promises";
import { afterAll, expect, test } from "vitest";
import { accountId, bucketName, putObject, r2, removeBucket } from "./helpers";

const created: string[] = [];

afterAll(async () => {
  for (const name of created) await removeBucket(name);
});

test("a wildcard in an allowed origin matches several subdomain levels and not the parent domain", async () => {
  const name = bucketName("corswild");
  created.push(name);
  const bucket = { account_id: accountId, bucket_name: name };
  await r2.createBucket({ account_id: accountId, name });
  await putObject(name, "a.txt", "a");
  await r2.putBucketCors({
    ...bucket,
    rules: [
      { allowed: { methods: ["GET"], origins: ["https://*.example.com"] } },
    ],
  });
  const { domain } = await r2.putManagedDomain({ ...bucket, enabled: true });

  // Returns the origin that R2 allows. Each request has its own query string,
  // so that a cached response can't answer it. For some seconds after public
  // access is enabled, a request can still get status 401, so it tries again.
  const deadline = Date.now() + 120_000;
  let n = 0;
  const allowed = async (origin: string): Promise<string | null> => {
    for (;;) {
      const response = await fetch(`https://${domain}/a.txt?n=${n++}`, {
        headers: { Origin: origin },
      });
      await response.arrayBuffer();
      if (response.status === 200) {
        return response.headers.get("access-control-allow-origin");
      }
      expect(response.status).toBe(401);
      if (Date.now() > deadline) throw new Error("the object isn't public");
      await sleep(2000);
    }
  };
  const match = "https://api.example.com";
  while ((await allowed(match)) !== match) {
    if (Date.now() > deadline) throw new Error("the CORS rule didn't apply");
    await sleep(2000);
  }

  // Each round has requests that the rule allows, which show that it still
  // applies when the other origins are refused.
  for (let round = 0; round < 3; round++) {
    const deep = "https://a.b.example.com";
    expect(await allowed(deep)).toBe(deep);
    expect(await allowed("https://example.com")).toBeNull();
    expect(await allowed("http://api.example.com")).toBeNull();
    expect(await allowed(match)).toBe(match);
  }
});
