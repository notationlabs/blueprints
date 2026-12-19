import { afterEach, beforeEach, expect, test, vi } from "vitest";

const zone = "zone.example";
const requests: string[] = [];
let answer: (method: string, url: URL) => unknown;

beforeEach(() => {
  requests.length = 0;
  vi.resetModules();
  vi.useFakeTimers();
  vi.stubEnv("CLOUDFLARE_API_TOKEN", "test");
  vi.stubEnv("CLOUDFLARE_ACCOUNT_ID", "account");
  vi.stubEnv("CLOUDFLARE_TEST_ZONE_ID", "zone");
  vi.stubEnv("CLOUDFLARE_TEST_ZONE_NAME", zone);
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    const method = init.method ?? "GET";
    requests.push(`${method} ${new URL(url).pathname.split("/").at(-1)}`);
    const body = answer(method, new URL(url));
    return Response.json({ success: true, errors: [], messages: [], ...body! });
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
const deletes = () => requests.filter((r) => r.startsWith("DELETE"));

test("the DNS cleanup deletes nothing when the list has a record that the run didn't make", async () => {
  const { cleanUp, run } = await import("../cloudflare/dns/helpers.ts");
  const own = { id: "own", name: `a.1.${run}.${zone}` };
  answer = () => ({ result: [own, { id: "other", name: zone }] });
  await expect(cleanUp()).rejects.toThrow("1 records that aren't expected");
  expect(deletes()).toEqual([]);
});

test("the email cleanup deletes no record when the list has one that the run didn't make", async () => {
  const { removeDomain, run } =
    await import("../cloudflare/email-sending/helpers.ts");
  const name = `${run}-a-1.${zone}`;
  answer = (_, url) =>
    url.pathname.endsWith("dns_records")
      ? { result: [{ id: "other", name: `_dmarc.${zone}`, meta: {} }] }
      : { result: { tag: "tag", name } };
  await expect(removeDomain({ tag: "tag", name })).rejects.toThrow(
    "1 records that aren't expected",
  );
  expect(deletes()).toEqual([]);
});

test("a sending domain isn't deleted when the list has the records of another domain of the run", async () => {
  const { removeDomain, run } =
    await import("../cloudflare/email-sending/helpers.ts");
  const name = `${run}-a-1.${zone}`;
  const other = Array.from({ length: 5 }, (_, i) => ({
    id: `r${i}`,
    name: `cf-bounce.${run}-b-2.${zone}`,
    meta: { read_only: true },
  }));
  let deleted = false;
  answer = (method, url) => {
    if (method === "DELETE") deleted = true;
    return url.pathname.endsWith("dns_records")
      ? { result: deleted ? [] : other }
      : { result: { tag: "tag", name } };
  };
  await expect(removeDomain({ tag: "tag", name })).rejects.toThrow(
    "5 records that aren't expected",
  );
  expect(deletes()).toEqual([]);
});

test("a sending domain isn't deleted before its locked records exist", async () => {
  const { removeDomain, run } =
    await import("../cloudflare/email-sending/helpers.ts");
  const name = `${run}-a-1.${zone}`;
  const locked = Array.from({ length: 5 }, (_, i) => ({
    id: `r${i}`,
    name: `${i ? "cf-bounce" : "cf-bounce._domainkey"}.${name}`,
    meta: { read_only: true },
  }));
  let state: "waiting" | "made" | "deleted" = "waiting";
  answer = (method, url) => {
    if (method === "DELETE") state = "deleted";
    if (!url.pathname.endsWith("dns_records"))
      return { result: { tag: "tag", name } };
    return { result: state === "made" ? locked : [] };
  };
  const removal = removeDomain({ tag: "tag", name });
  await vi.advanceTimersByTimeAsync(60_000);
  expect(deletes()).toEqual([]);
  state = "made";
  await vi.advanceTimersByTimeAsync(10_000);
  await removal;
  expect(deletes()).toEqual(["DELETE tag"]);

  state = "waiting";
  const late = expect(removeDomain({ tag: "tag", name })).rejects.toThrow(
    `${name} (tag) is left`,
  );
  await vi.advanceTimersByTimeAsync(200_000);
  await late;
  expect(deletes()).toEqual(["DELETE tag"]);
});
