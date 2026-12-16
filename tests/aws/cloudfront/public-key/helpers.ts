import { generateKeyPairSync } from "node:crypto";
import { afterAll } from "vitest";
import { type CreatePublicKeyInput } from "../../../../blueprints/aws/cloudfront/index.ts";
import { cloudfront, deleteIfPresent, name, sdk } from "../helpers.ts";

export { cloudfront };
export { failure, withoutMetadata } from "../helpers.ts";

/** A new RSA 2048-bit public key in PEM, as SubjectPublicKeyInfo. */
export function rsaKey(bits = 2048, type: "spki" | "pkcs1" = "spki"): string {
  return generateKeyPairSync("rsa", { modulusLength: bits }).publicKey.export({
    type,
    format: "pem",
  }) as string;
}

/** A new ECDSA public key in PEM, on P-256 unless `curve` says otherwise. */
export function ecKey(curve = "prime256v1"): string {
  return generateKeyPairSync("ec", { namedCurve: curve }).publicKey.export({
    type: "spki",
    format: "pem",
  }) as string;
}

/** Deletes a public key that a test created. Ignores one that doesn't exist. */
export async function destroyPublicKey(Id: string): Promise<void> {
  await deleteIfPresent(async () => {
    const { ETag } = await sdk.getPublicKey({ Id });
    await sdk.deletePublicKey({ Id, IfMatch: ETag });
  });
}

/** The config of a new public key, with new names and a new RSA key. */
export function keyConfig(
  config: Partial<CreatePublicKeyInput["PublicKeyConfig"]> = {},
): CreatePublicKeyInput["PublicKeyConfig"] {
  return {
    CallerReference: name("ref"),
    Name: name("pk"),
    EncodedKey: rsaKey(),
    ...config,
  };
}

/**
 * Registers an afterAll that deletes every public key that the returned
 * function creates. The account allows only 10 public keys, which other tests
 * share, so a test should `destroy` a key as soon as it is done with it. The
 * returned function creates a key from `keyConfig(config)` and returns
 * CreatePublicKey's answer. `create.track(id)` registers a key that a test
 * created itself.
 */
export function publicKeys() {
  const ids = new Set<string>();
  afterAll(async () => {
    for (const id of ids) await destroyPublicKey(id);
  });
  const create = async (
    config: Partial<CreatePublicKeyInput["PublicKeyConfig"]> = {},
  ) => {
    const answer = await cloudfront.createPublicKey({
      PublicKeyConfig: keyConfig(config),
    });
    ids.add(answer.PublicKey!.Id);
    return answer;
  };
  create.track = (id: string) => ids.add(id);
  create.destroy = async (id: string) => {
    await destroyPublicKey(id);
    ids.delete(id);
  };
  return create;
}

// The blueprint's error entries that the tests check.
export const invalidArgument = {
  kind: "invalid input",
  code: "InvalidArgument",
  status: 400,
} as const;
export const noSuchPublicKey = {
  kind: "not found",
  code: "NoSuchPublicKey",
  status: 404,
} as const;
