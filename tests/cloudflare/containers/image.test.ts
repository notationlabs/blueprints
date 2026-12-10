import { afterEach, beforeEach, expect, test, vi } from "vitest";

// The helpers read the account ID when they're imported.
vi.hoisted(() => {
  process.env.CLOUDFLARE_ACCOUNT_ID ??= "c".repeat(32);
});

import { ok } from "../helpers.ts";
import { GuardError } from "./guard.ts";
import { deleteTestImage, type TestImage } from "./image.ts";

// These tests don't reach Cloudflare or its registry: fetch is replaced. It
// answers the credentials call, and the registry's requests with `answers`.

const account = "a".repeat(32);
const digest = `sha256:${"b".repeat(64)}`;
const repository = `${account}/bp-unit-00000000`;
const image: TestImage = {
  image: `registry.cloudflare.com/${repository}@${digest}`,
  tagged: `registry.cloudflare.com/${repository}:latest`,
  repository,
  tag: "latest",
  digest,
};

const manifest = `https://registry.cloudflare.com/v2/${repository}/manifests/${digest}`;
const tag = `https://registry.cloudflare.com/v2/${repository}/manifests/latest`;

let fetch: ReturnType<typeof vi.fn>;
let answers: Record<string, number>;
// Statuses that a request answers with, one per call, before `answers`.
let queued: Record<string, number[]>;
// The digest that a HEAD of the tag answers with.
let named: string | null;
// Whether a 2xx DELETE makes the HEADs after it answer 404.
let removes: boolean;

// The registry's requests that fetch was called with, as `<METHOD> <url>`.
const requests = () =>
  fetch.mock.calls
    .filter(([url]) => String(url).startsWith("https://registry."))
    .map(([url, init]) => `${(init as RequestInit).method} ${String(url)}`);

beforeEach(() => {
  vi.stubEnv("CLOUDFLARE_API_TOKEN", "token");
  answers = {};
  queued = {};
  named = digest;
  removes = false;
  fetch = vi.fn(async (url: string | URL, init: RequestInit) => {
    if (String(url).startsWith("https://api.cloudflare.com/")) {
      return Response.json(
        ok({ account_id: account, username: "v1", password: "jwt" }),
      );
    }
    const key = `${init.method} ${String(url)}`;
    const status = queued[key]?.shift() ?? answers[key] ?? 500;
    const headers: Record<string, string> =
      String(url) === tag && named ? { "Docker-Content-Digest": named } : {};
    if (removes && init.method === "DELETE" && status < 300) {
      answers[`HEAD ${tag}`] = 404;
      answers[`HEAD ${manifest}`] = 404;
    }
    return new Response(null, { status, headers });
  });
  vi.stubGlobal("fetch", fetch);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

// The answers of a deletion that removes the image: the tag names the
// manifest until the DELETE, and neither is found after it.
function deletes(status = 204) {
  answers = { [`HEAD ${tag}`]: 200, [`DELETE ${tag}`]: status };
  removes = true;
}

test("deleteTestImage checks that the tag names the digest, deletes the tag, with Basic auth and the manifest types, then checks that the digest and the tag are gone", async () => {
  deletes();
  await deleteTestImage(image);
  expect(requests()).toEqual([
    `HEAD ${tag}`,
    `DELETE ${tag}`,
    `HEAD ${manifest}`,
    `HEAD ${tag}`,
  ]);
  expect(requests()).not.toContain(
    "PUT https://registry.cloudflare.com/v2/gc/layers",
  );
  const [, init] = fetch.mock.calls.find(
    ([, init]) => (init as RequestInit).method === "DELETE",
  )!;
  const headers = (init as RequestInit).headers as Record<string, string>;
  expect(headers.Authorization).toBe(
    `Basic ${Buffer.from("v1:jwt").toString("base64")}`,
  );
  expect(headers.Accept).toContain(
    "application/vnd.oci.image.manifest.v1+json",
  );
});

test("deleteTestImage leaves a tag that names another manifest", async () => {
  answers = { [`HEAD ${tag}`]: 200 };
  named = `sha256:${"c".repeat(64)}`;
  await expect(deleteTestImage(image)).rejects.toThrow(
    `${repository}:latest names ${named}, not ${digest}`,
  );
  expect(requests()).toEqual([`HEAD ${tag}`]);
});

test("deleteTestImage throws when the DELETE answers 404, and checks nothing after", async () => {
  answers = { [`HEAD ${tag}`]: 200, [`DELETE ${tag}`]: 404 };
  await expect(deleteTestImage(image)).rejects.toThrow(
    `DELETE /v2/${repository}/manifests/latest failed with 404`,
  );
  expect(requests()).toEqual([`HEAD ${tag}`, `DELETE ${tag}`]);
});

test("deleteTestImage takes a DELETE that answers a 2xx other than 204 when the HEADs after it answer 404, and throws for a 5xx", async () => {
  deletes(202);
  await deleteTestImage(image);
  removes = false;
  answers = { [`HEAD ${tag}`]: 200, [`DELETE ${tag}`]: 503 };
  await expect(deleteTestImage(image)).rejects.toThrow("failed with 503");
});

test("deleteTestImage asks again, every 5 seconds, while the tag is still there after the DELETE", async () => {
  vi.useFakeTimers();
  deletes();
  // The tag answers 200 to the first two checks after the DELETE.
  queued = { [`HEAD ${tag}`]: [200, 200, 200] };
  const deleted = deleteTestImage(image);
  await vi.advanceTimersByTimeAsync(5_000);
  expect(requests()).toHaveLength(6);
  await vi.advanceTimersByTimeAsync(5_000);
  await deleted;
  expect(requests()).toEqual([
    `HEAD ${tag}`,
    `DELETE ${tag}`,
    `HEAD ${manifest}`,
    `HEAD ${tag}`,
    `HEAD ${manifest}`,
    `HEAD ${tag}`,
    `HEAD ${manifest}`,
    `HEAD ${tag}`,
  ]);
});

test("deleteTestImage throws when the manifest or the tag is still there 5 minutes after the DELETE", async () => {
  vi.useFakeTimers();
  answers = {
    [`HEAD ${tag}`]: 200,
    [`DELETE ${tag}`]: 204,
    [`HEAD ${manifest}`]: 404,
  };
  const tagLeft = expect(deleteTestImage(image)).rejects.toThrow(
    `wasn't deleted after 5 minutes: HEAD /v2/${repository}/manifests/latest answered 200`,
  );
  await vi.advanceTimersByTimeAsync(5 * 60_000);
  await tagLeft;
  // A check at the start and one every 5 seconds until the deadline.
  expect(
    requests().filter((request) => request === `HEAD ${manifest}`),
  ).toHaveLength(61);
  answers[`HEAD ${manifest}`] = 200;
  answers[`HEAD ${tag}`] = 404;
  queued = { [`HEAD ${tag}`]: [200] };
  const manifestLeft = expect(deleteTestImage(image)).rejects.toThrow(
    `wasn't deleted after 5 minutes: HEAD /v2/${repository}/manifests/${digest} answered 200`,
  );
  await vi.advanceTimersByTimeAsync(5 * 60_000);
  await manifestLeft;
});

test("deleteTestImage refuses a digest that isn't one, a tag that is a digest, and a repository that isn't a test one, without a registry request", async () => {
  await expect(deleteTestImage({ ...image, digest: "latest" })).rejects.toThrow(
    "isn't a manifest digest",
  );
  await expect(deleteTestImage({ ...image, tag: digest })).rejects.toThrow(
    "isn't a tag",
  );
  await expect(
    deleteTestImage({ ...image, repository: `${account}/production` }),
  ).rejects.toThrow(GuardError);
  expect(requests()).toEqual([]);
});
