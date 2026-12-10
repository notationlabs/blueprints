import { createHash, randomBytes } from "node:crypto";
import { gzipSync } from "node:zlib";
import { assertTestRepository, call } from "./guard.ts";
import { accountId } from "../helpers.ts";

// The tests' own images. Each test file builds a minimal image in memory and
// pushes it to the account's Cloudflare registry, under a `bp-` repository,
// through the registry's HTTP API, the OCI distribution API. No test uses an
// image that it didn't push. The registry's API isn't Cloudflare's API, so its
// calls are made with fetch. The guard refuses a request that changes a
// repository other than a `bp-` one.

export const REGISTRY = "registry.cloudflare.com";

const CREDENTIALS =
  "POST /accounts/{account_id}/containers/registries/{domain}/credentials";

const sha256 = (bytes: Uint8Array) =>
  `sha256:${createHash("sha256").update(bytes).digest("hex")}`;

// A tar archive with one file, as `docker build` would make a layer of it.
function tar(name: string, content: Uint8Array): Uint8Array {
  const header = Buffer.alloc(512);
  const field = (offset: number, length: number, value: string) =>
    header.write(value, offset, length, "ascii");
  const octal = (value: number, length: number) =>
    value.toString(8).padStart(length - 1, "0") + "\0";
  field(0, 100, name);
  field(100, 8, octal(0o755, 8));
  field(108, 8, octal(0, 8));
  field(116, 8, octal(0, 8));
  field(124, 12, octal(content.length, 12));
  field(136, 12, octal(0, 12));
  field(148, 8, " ".repeat(8));
  field(156, 1, "0");
  field(257, 6, "ustar\0");
  field(263, 2, "00");
  let sum = 0;
  for (const byte of header) sum += byte;
  field(148, 8, sum.toString(8).padStart(6, "0") + "\0 ");
  const padding = (512 - (content.length % 512)) % 512;
  return Buffer.concat([
    header,
    Buffer.from(content),
    Buffer.alloc(padding),
    Buffer.alloc(1024),
  ]);
}

/** Credentials for the account's Cloudflare registry. */
export async function registryCredentials(
  permissions: ("push" | "pull")[] = ["push", "pull"],
) {
  const { result } = await call<{
    result: { account_id: string; username: string; password: string };
  }>(CREDENTIALS, {
    path: { account_id: accountId, domain: REGISTRY },
    body: { expiration_minutes: 15, permissions },
  });
  return result;
}

type Credentials = Awaited<ReturnType<typeof registryCredentials>>;

// Wrangler sends the username `v1` on the registry's HTTP requests.
const authorization = (credentials: Credentials) =>
  `Basic ${Buffer.from(`v1:${credentials.password}`).toString("base64")}`;

// The manifest types that the tests push, or that a registry may answer with,
// for the Accept header of a request that reads or deletes a manifest.
// Wrangler's `containers images delete` sends the same header.
const MANIFEST_TYPES =
  "application/vnd.oci.image.manifest.v1+json, application/vnd.docker.distribution.manifest.v2+json";

/**
 * Sends a request to the registry's HTTP API and returns its response. Throws
 * when the status isn't 2xx, unless it is one of `allow`. A 404 is an error
 * unless the caller allows it: before, every request let a 404 through, so a
 * DELETE that deleted nothing passed for a success.
 */
async function registry(
  credentials: Credentials,
  method: string,
  url: string,
  init: {
    body?: Uint8Array;
    headers?: Record<string, string>;
    allow?: number[];
  } = {},
): Promise<Response> {
  // A request that may change something names only a test repository.
  if (method !== "GET" && method !== "HEAD") {
    const path = new URL(url, `https://${REGISTRY}`).pathname;
    assertTestRepository(
      path.replace(/^\/v2\//, "").replace(/\/(blobs|manifests)\/.*$/, ""),
    );
  }
  const response = await fetch(
    url.startsWith("https://") ? url : `https://${REGISTRY}${url}`,
    {
      method,
      headers: { Authorization: authorization(credentials), ...init.headers },
      body: init.body as BodyInit | undefined,
    },
  );
  if (!response.ok && !init.allow?.includes(response.status)) {
    throw new Error(
      `${method} ${url} failed with ${response.status}: ${await response.text()}`,
    );
  }
  return response;
}

async function pushBlob(
  credentials: Credentials,
  repository: string,
  bytes: Uint8Array,
): Promise<string> {
  const digest = sha256(bytes);
  const start = await registry(
    credentials,
    "POST",
    `/v2/${repository}/blobs/uploads/`,
  );
  const location = new URL(
    start.headers.get("Location")!,
    `https://${REGISTRY}`,
  );
  location.searchParams.set("digest", digest);
  await registry(credentials, "PUT", location.toString(), {
    body: bytes,
    headers: { "Content-Type": "application/octet-stream" },
  });
  return digest;
}

export interface TestImage {
  /** The image pinned by its digest, as an application's `image` takes it. */
  image: string;
  /** The image by its tag. */
  tagged: string;
  repository: string;
  tag: string;
  digest: string;
}

/**
 * Builds a minimal linux/amd64 image, with one layer of one small file, and
 * pushes it to `bp-<label>-<random>` in the account's Cloudflare registry,
 * under `namespace`, the account's ID from the credentials by default. The
 * image can't run anything: the tests start no container.
 */
export async function pushTestImage(
  label: string,
  namespace?: string,
): Promise<TestImage> {
  const credentials = await registryCredentials();
  const name = `bp-${label}-${randomBytes(4).toString("hex")}`;
  const repository = `${namespace ?? credentials.account_id}/${name}`;
  const layerTar = tar("bp", Buffer.from(`${name}\n`));
  const layer = gzipSync(layerTar);
  const config = Buffer.from(
    JSON.stringify({
      architecture: "amd64",
      os: "linux",
      config: { Cmd: ["/bp"] },
      rootfs: { type: "layers", diff_ids: [sha256(layerTar)] },
    }),
  );
  const configDigest = await pushBlob(credentials, repository, config);
  const layerDigest = await pushBlob(credentials, repository, layer);
  const manifest = Buffer.from(
    JSON.stringify({
      schemaVersion: 2,
      mediaType: "application/vnd.oci.image.manifest.v1+json",
      config: {
        mediaType: "application/vnd.oci.image.config.v1+json",
        digest: configDigest,
        size: config.length,
      },
      layers: [
        {
          mediaType: "application/vnd.oci.image.layer.v1.tar+gzip",
          digest: layerDigest,
          size: layer.length,
        },
      ],
    }),
  );
  const tag = "latest";
  await registry(credentials, "PUT", `/v2/${repository}/manifests/${tag}`, {
    body: manifest,
    headers: { "Content-Type": "application/vnd.oci.image.manifest.v1+json" },
  });
  const digest = sha256(manifest);
  return {
    image: `${REGISTRY}/${repository}@${digest}`,
    tagged: `${REGISTRY}/${repository}:${tag}`,
    repository,
    tag,
    digest,
  };
}

/**
 * The status with which the registry answers the start of a blob upload to
 * `repository`, which a push makes first. When the registry accepts it, the
 * upload is cancelled before it stores anything.
 */
export async function uploadStatus(repository: string): Promise<number> {
  assertTestRepository(repository);
  const credentials = await registryCredentials();
  const response = await fetch(
    `https://${REGISTRY}/v2/${repository}/blobs/uploads/`,
    { method: "POST", headers: { Authorization: authorization(credentials) } },
  );
  const location = response.headers.get("Location");
  if (response.ok && location) {
    await fetch(new URL(location, `https://${REGISTRY}`), {
      method: "DELETE",
      headers: { Authorization: authorization(credentials) },
    });
  }
  return response.status;
}

/** The status of a HEAD of the image's manifest, by its digest. */
export async function manifestStatus(image: TestImage): Promise<number> {
  const credentials = await registryCredentials(["pull"]);
  const response = await registry(
    credentials,
    "HEAD",
    `/v2/${image.repository}/manifests/${image.digest}`,
    { headers: { Accept: MANIFEST_TYPES }, allow: [404] },
  );
  return response.status;
}

// How long the registry may take to stop finding an image after the DELETE
// of its tag, and how often it is asked meanwhile.
const DELETE_TIMEOUT_MS = 5 * 60_000;
const DELETE_POLL_MS = 5_000;

/**
 * Deletes an image that `pushTestImage` pushed, and throws unless the registry
 * stops finding both its manifest and its tag within 5 minutes. A 404 on the
 * DELETE throws too: it means the registry didn't find the tag, so the image
 * may be left.
 */
export async function deleteTestImage(image: TestImage): Promise<void> {
  assertTestRepository(image.repository);
  if (!/^sha256:[0-9a-f]{64}$/.test(image.digest)) {
    throw new Error(`${image.digest} isn't a manifest digest`);
  }
  if (!/^[A-Za-z0-9_][A-Za-z0-9_.-]{0,127}$/.test(image.tag)) {
    throw new Error(`${image.tag} isn't a tag`);
  }
  // The registry has no delete permission: the push permission allows a
  // DELETE, as Wrangler's `containers images delete` shows.
  const credentials = await registryCredentials();
  const tag = `/v2/${image.repository}/manifests/${image.tag}`;
  // The tag is deleted only while it names the image's manifest, so that a
  // tag that was moved to another image is left alone.
  const head = await registry(credentials, "HEAD", tag, {
    headers: { Accept: MANIFEST_TYPES },
  });
  const current = head.headers.get("Docker-Content-Digest");
  if (current !== image.digest) {
    throw new Error(
      `${image.repository}:${image.tag} names ${current}, not ${image.digest}`,
    );
  }
  // Cloudflare's registry deletes an image by its tag, as Wrangler's
  // `containers images delete` does. A DELETE by the manifest's digest
  // answered 2xx but left the manifest and the tag: HEADs of both still
  // answered 200, and the tags list still had the tag and the digest. A
  // DELETE of the tag then removed both. Wrangler then sends PUT /v2/gc/layers, which collects the
  // unreferenced layers of the whole account; the tests don't, since the
  // account's registry holds production images.
  await registry(credentials, "DELETE", tag, {
    headers: { Accept: MANIFEST_TYPES },
  });
  // The registry deletes the tag some time after the DELETE answers: a HEAD
  // of the tag answered 200 for a while before it answered 404. So both are
  // asked again until both answer 404.
  const urls = [image.digest, image.tag].map(
    (reference) => `/v2/${image.repository}/manifests/${reference}`,
  );
  const deadline = Date.now() + DELETE_TIMEOUT_MS;
  for (;;) {
    const found: string[] = [];
    for (const url of urls) {
      const check = await registry(credentials, "HEAD", url, {
        headers: { Accept: MANIFEST_TYPES },
        allow: [404],
      });
      if (check.status !== 404)
        found.push(`HEAD ${url} answered ${check.status}`);
    }
    if (found.length === 0) return;
    if (Date.now() >= deadline) {
      throw new Error(
        `${image.repository}@${image.digest} wasn't deleted after ${DELETE_TIMEOUT_MS / 60_000} minutes: ${found.join(", ")}`,
      );
    }
    await new Promise((resolve) => setTimeout(resolve, DELETE_POLL_MS));
  }
}
