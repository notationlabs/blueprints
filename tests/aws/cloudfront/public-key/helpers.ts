import { generateKeyPairSync } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import { afterAll } from "vitest";
import {
  AwsError,
  AwsNetworkError,
  CloudFront,
  type CreatePublicKeyInput,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { credentials, name, region, sdk } from "../helpers.ts";

export const cloudfront = new CloudFront({ region, credentials });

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

// Retries a clean-up call while CloudFront throttles the account, which the
// other tests of the account share.
async function retrying(call: () => Promise<unknown>): Promise<void> {
  for (let attempt = 0; ; attempt++) {
    try {
      await call();
      return;
    } catch (error) {
      const code = (error as { name?: string }).name;
      if (code === "NoSuchPublicKey") return;
      if (attempt < 10 && code === "Throttling") {
        await sleep(2000);
        continue;
      }
      throw error;
    }
  }
}

/** Deletes a public key that a test created. Ignores one that doesn't exist. */
export async function destroyPublicKey(Id: string): Promise<void> {
  await retrying(async () => {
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

// Awaits a call that must fail and returns the error that AWS answered with,
// as the call threw it. Throws any other error, and fails when the call
// succeeds.
export async function failure(promise: Promise<unknown>): Promise<AwsError> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof AwsError && !(error instanceof AwsNetworkError)) {
      return error;
    }
    throw error;
  }
  throw new Error("expected the call to fail, but it succeeded");
}

// The client returns the SDK's response as it is. Its output types leave out
// the SDK's `$metadata`.
export function withoutMetadata<T extends object>(response: T): T {
  const { $metadata, ...rest } = response as T & { $metadata?: unknown };
  return rest as T;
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
