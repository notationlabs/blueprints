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

// The registry's requests that fetch was called with, as `<METHOD> <url>`.
const requests = () =>
  fetch.mock.calls
    .filter(([url]) => String(url).startsWith("https://registry."))
    .map(([url, init]) => `${(init as RequestInit).method} ${String(url)}`);

beforeEach(() => {
  vi.stubEnv("CLOUDFLARE_API_TOKEN", "token");
  answers = {};
  fetch = vi.fn(async (url: string | URL, init: RequestInit) => {
    if (String(url).startsWith("https://api.cloudflare.com/")) {
      return Response.json(
        ok({ account_id: account, username: "v1", password: "jwt" }),
      );
    }
    const status = answers[`${init.method} ${String(url)}`] ?? 500;
    return new Response(null, { status });
  });
  vi.stubGlobal("fetch", fetch);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

test("deleteTestImage deletes the manifest by its digest, with Basic auth and the manifest types, then checks that the digest and the tag are gone", async () => {
  answers = {
    [`DELETE ${manifest}`]: 202,
    [`HEAD ${manifest}`]: 404,
    [`HEAD ${tag}`]: 404,
  };
  await deleteTestImage(image);
  expect(requests()).toEqual([
    `DELETE ${manifest}`,
    `HEAD ${manifest}`,
    `HEAD ${tag}`,
  ]);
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

test("deleteTestImage throws when the DELETE answers 404, and checks nothing after", async () => {
  answers = { [`DELETE ${manifest}`]: 404 };
  await expect(deleteTestImage(image)).rejects.toThrow(
    `DELETE /v2/${repository}/manifests/${digest} failed with 404`,
  );
  expect(requests()).toEqual([`DELETE ${manifest}`]);
});

test("deleteTestImage takes a DELETE that answers a 2xx other than 202 when the HEADs after it answer 404, and throws for a 5xx", async () => {
  answers = {
    [`DELETE ${manifest}`]: 200,
    [`HEAD ${manifest}`]: 404,
    [`HEAD ${tag}`]: 404,
  };
  await deleteTestImage(image);
  answers[`DELETE ${manifest}`] = 503;
  await expect(deleteTestImage(image)).rejects.toThrow("failed with 503");
});

test("deleteTestImage throws when the manifest or the tag is still there after the DELETE", async () => {
  answers = {
    [`DELETE ${manifest}`]: 202,
    [`HEAD ${manifest}`]: 404,
    [`HEAD ${tag}`]: 200,
  };
  await expect(deleteTestImage(image)).rejects.toThrow(
    `HEAD /v2/${repository}/manifests/latest answered 200`,
  );
  answers[`HEAD ${manifest}`] = 200;
  await expect(deleteTestImage(image)).rejects.toThrow(
    `HEAD /v2/${repository}/manifests/${digest} answered 200`,
  );
});

test("deleteTestImage refuses a reference that isn't a digest, and a repository that isn't a test one, without a registry request", async () => {
  await expect(deleteTestImage({ ...image, digest: "latest" })).rejects.toThrow(
    "isn't a manifest digest",
  );
  await expect(
    deleteTestImage({ ...image, repository: `${account}/production` }),
  ).rejects.toThrow(GuardError);
  expect(requests()).toEqual([]);
});
