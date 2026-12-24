import { setTimeout as sleep } from "node:timers/promises";
import { afterAll, beforeAll, expect, test } from "vitest";
import {
  account_id,
  cleanUp,
  createRecord,
  deleteRecord,
  host,
  makeRoute,
  makeWorker,
  onCleanup,
  routing,
  unique,
  zoneId as zone_id,
  zoneName,
} from "../helpers.ts";

afterAll(cleanUp);

/** Adds a proxied record for a discard address, so that requests for the name reach Cloudflare's proxy. */
async function serve(name: string) {
  const record = { type: "AAAA", name, content: "100::", proxied: true };
  const { id } = (await createRecord(record))!.result as { id: string };
  onCleanup(() => deleteRecord(id));
}

const get = (url: string) =>
  fetch(url, {
    redirect: "manual",
    signal: AbortSignal.timeout(10_000),
  }).then(
    (response) => response.text(),
    () => undefined,
  );

const poll = (url: string, timeout = 60_000) =>
  expect.poll(() => get(url), { timeout, interval: 1_000 });

const name = host("serving");
const unicode = `${unique("bücher")}.${zoneName}`;
const mixed = host("Mixed");
const [wild, sub] = [unique("wild"), unique("sub")];
const at = (path: string) => `https://${name}${path}`;
let wide: string;
let narrow: string;

beforeAll(async () => {
  wide = await makeWorker("wide");
  narrow = await makeWorker("narrow");
  for (const served of [
    name,
    unicode,
    mixed.toLowerCase(),
    `${wild}.${zoneName}`,
    `${sub}${wild}.${zoneName}`,
  ])
    await serve(served);
  await makeRoute(`${name}/old/*`, narrow);
  await makeRoute(`${name}/off-old/*`);
  await makeRoute(`${name}/*`, wide);
  // Wait before the first request: a resolver that is asked too early caches
  // the missing name.
  await sleep(15_000);
});

test("the most specific path answers, whether its route is older or newer than the others, and a route without a Worker turns off the less specific ones", async () => {
  await makeRoute(`${name}/new/*`, narrow);
  await makeRoute(`${name}/off-new/*`);

  await poll(at("/other"), 120_000).toBe(wide);
  await poll(at("/new/a")).toBe(narrow);
  expect(await get(at("/old/a"))).toBe(narrow);
  for (const path of ["/off-old/a", "/off-new/a"]) {
    await poll(at(path)).not.toBe(wide);
    // Cloudflare asks the origin, which the discard address doesn't reach.
    expect((await fetch(at(path))).status).toBe(522);
  }
});

test("the path is case sensitive, and only a pattern with a wildcard at its end matches a query string", async () => {
  await makeRoute(`${name}/exact`, narrow);
  await makeRoute(`${name}/Case/*`, narrow);
  await poll(at("/exact")).toBe(narrow);
  await poll(at("/Case/a")).toBe(narrow);
  expect(await get(at("/exact?a=b"))).toBe(wide);
  expect(await get(at("/case/a"))).toBe(wide);
  expect(await get(at("/other?a=b"))).toBe(wide);
});

test("a pattern with upper-case letters in the host name matches no requests until a PUT sends it in lower case", async () => {
  const { id: route_id } = await makeRoute(`${mixed}/*`, wide);
  const control = `${name}/control/*`;
  await makeRoute(control, narrow);
  await poll(at("/control/a")).toBe(narrow);
  await sleep(10_000);
  for (const url of [`https://${mixed}/`, `https://${mixed.toLowerCase()}/`])
    expect((await fetch(url)).status).toBe(522);

  const pattern = `${mixed.toLowerCase()}/*`;
  await routing.replaceRoute({ zone_id, route_id, pattern, script: wide });
  await poll(`https://${mixed}/`).toBe(wide);
});

test("a pattern with Unicode in the host name matches the requests for the name in Punycode", async () => {
  await makeRoute(`${unicode}/*`, wide);
  await poll(new URL(`https://${unicode}/`).href).toBe(wide);
});

test("an exact host name wins over a wildcard, and `*name` also matches the names that end in `name`", async () => {
  const [short, long] = [`${wild}.${zoneName}`, `${sub}${wild}.${zoneName}`];
  await makeRoute(`${long}/exact/*`, narrow);
  await makeRoute(`*${short}/*`, wide);
  await poll(`https://${short}/`).toBe(wide);
  await poll(`https://${long}/`).toBe(wide);
  await poll(`https://${long}/exact/a`).toBe(narrow);
});

test("a pattern without a scheme matches HTTPS, and one with `http://` doesn't", async () => {
  await makeRoute(`${name}/scheme/*`, wide);
  await makeRoute(`http://${name}/scheme/plain/*`, narrow);
  await makeRoute(`https://${name}/scheme/secure/*`, narrow);
  await poll(at("/scheme/a")).toBe(wide);
  await poll(at("/scheme/secure/a")).toBe(narrow);
  expect(await get(at("/scheme/plain/a"))).toBe(wide);
});

test("a create, a change of the Worker and a delete reach the requests within a minute", async () => {
  const pattern = `${name}/timing/*`;
  const url = at("/timing/a");
  const seconds: Record<string, number> = {};
  const time = async (step: string, body: string) => {
    const start = Date.now();
    await poll(url).toBe(body);
    seconds[step] = Math.round((Date.now() - start) / 1000);
  };
  const { id: route_id } = await makeRoute(pattern, narrow);
  await time("create", narrow);
  await routing.replaceRoute({ zone_id, route_id, pattern, script: wide });
  await time("change", wide);
  const { id: inner } = await makeRoute(`${name}/timing/a`, narrow);
  await time("second create", narrow);
  await routing.deleteRoute({ zone_id, route_id: inner });
  await time("delete", wide);
  console.log("seconds until requests saw the change:", seconds);
});

test("a route wins over a custom domain of the same host name, and its Worker reaches the domain's Worker with fetch", async () => {
  const hostname = host("domain");
  const behind = await makeWorker("behind");
  const front = await makeWorker("front", { passes: true });
  await makeRoute(`${hostname}/*`, front);
  await routing.putCustomDomain({ account_id, hostname, service: behind });
  await sleep(15_000);
  // The certificate of a custom domain can take minutes.
  await poll(`https://${hostname}/`, 480_000).toBe(`${front}>${behind}`);
});
