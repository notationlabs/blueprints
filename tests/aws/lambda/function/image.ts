import { createHash } from "node:crypto";
import { gzipSync } from "node:zlib";
import { ECR } from "@aws-sdk/client-ecr";
import { afterAll, beforeAll } from "vitest";
import { name } from "../helpers.ts";
import { admin } from "./vpc.ts";

// The tests' user, e2euser, has no ECR permissions, so this file makes the
// repository, pushes the image and deletes both with the admin keys (see
// vpc.ts). The image is pushed through ECR's API, so the tests need no
// Docker. Every Lambda call is made with the tests' user.
//
// No test uses it yet. CreateFunction with an image from this repository is
// refused with AccessDeniedException 'Lambda does not have permission to
// access the ECR image. Check the ECR permissions.': Lambda adds a repository
// policy that lets it pull the image only when the caller may call
// ecr:GetRepositoryPolicy and ecr:SetRepositoryPolicy, which the tests' user
// may not, and the admin keys may not set policies.
export const ecr = new ECR(admin);

/** A new ECR repository with one image, for Image functions. */
export interface Repository {
  repositoryName: string;
  /** The image's URI by tag, which CreateFunction's ImageUri takes. */
  imageUri: string;
  imageDigest: string;
}

const sha256 = (data: Buffer) =>
  `sha256:${createHash("sha256").update(data).digest("hex")}`;

// A tar archive with one executable file.
function tar(path: string, text: string): Buffer {
  const data = Buffer.from(text);
  const header = Buffer.alloc(512);
  header.write(path, 0);
  header.write("0000755\0", 100);
  header.write("0000000\0", 108);
  header.write("0000000\0", 116);
  header.write(`${data.length.toString(8).padStart(11, "0")}\0`, 124);
  header.write("00000000000\0", 136);
  header.write("        ", 148);
  header.write("0", 156);
  header.write("ustar\0", 257);
  header.write("00", 263);
  let sum = 0;
  for (const byte of header) sum += byte;
  header.write(`${sum.toString(8).padStart(6, "0")}\0 `, 148);
  const padding = Buffer.alloc((512 - (data.length % 512)) % 512);
  return Buffer.concat([header, data, padding, Buffer.alloc(1024)]);
}

// Uploads a blob, as ECR's layer upload does for each layer and the config.
async function upload(repositoryName: string, blob: Buffer) {
  const { uploadId } = await ecr.initiateLayerUpload({ repositoryName });
  await ecr.uploadLayerPart({
    repositoryName,
    uploadId,
    partFirstByte: 0,
    partLastByte: blob.length - 1,
    layerPartBlob: blob,
  });
  await ecr.completeLayerUpload({
    repositoryName,
    uploadId,
    layerDigests: [sha256(blob)],
  });
}

// Pushes an x86_64 Linux image whose entry point is a shell script, which
// is enough for Lambda to make the function Active. The tests never invoke
// it.
async function pushImage(repositoryName: string, tag: string) {
  const layer = tar("bootstrap", "#!/bin/sh\nexit 1\n");
  const gzipped = gzipSync(layer);
  const config = Buffer.from(
    JSON.stringify({
      architecture: "amd64",
      os: "linux",
      config: { Entrypoint: ["/bootstrap"] },
      rootfs: { type: "layers", diff_ids: [sha256(layer)] },
    }),
  );
  await upload(repositoryName, gzipped);
  await upload(repositoryName, config);
  const mediaType = "application/vnd.docker.distribution.manifest.v2+json";
  const manifest = JSON.stringify({
    schemaVersion: 2,
    mediaType,
    config: {
      mediaType: "application/vnd.docker.container.image.v1+json",
      size: config.length,
      digest: sha256(config),
    },
    layers: [
      {
        mediaType: "application/vnd.docker.image.rootfs.diff.tar.gzip",
        size: gzipped.length,
        digest: sha256(gzipped),
      },
    ],
  });
  const { image } = await ecr.putImage({
    repositoryName,
    imageManifest: manifest,
    imageManifestMediaType: mediaType,
    imageTag: tag,
  });
  return image!.imageId!.imageDigest!;
}

/**
 * Makes a repository with one image in beforeAll, with the admin keys, and
 * deletes the repository and its images after the file's tests. Call it
 * before `functions()`. The returned object is filled in once beforeAll has
 * run.
 */
export function repository(): Repository {
  const made: Partial<Repository> = {};
  beforeAll(async () => {
    const repositoryName = name("ecr");
    const { repository } = await ecr.createRepository({
      repositoryName,
      tags: [{ Key: "Name", Value: repositoryName }],
    });
    made.repositoryName = repositoryName;
    made.imageDigest = await pushImage(repositoryName, "v1");
    made.imageUri = `${repository!.repositoryUri!}:v1`;
  });
  afterAll(async () => {
    if (made.repositoryName) {
      await ecr.deleteRepository({
        repositoryName: made.repositoryName,
        force: true,
      });
    }
  });
  return made as Repository;
}

/** Deletes the repository's image, with the admin keys. */
export async function deleteImage({ repositoryName, imageDigest }: Repository) {
  await ecr.batchDeleteImage({
    repositoryName,
    imageIds: [{ imageDigest }],
  });
}
