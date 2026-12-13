import { setTimeout as sleep } from "node:timers/promises";
import { afterAll, beforeAll, expect } from "vitest";
import {
  AwsInvalidInputError,
  type AwsError,
  type CreateFieldLevelEncryptionProfileInput,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { name, sdk } from "../helpers.ts";
import {
  cloudfront,
  destroyPublicKey,
  failure,
  keyConfig,
} from "../public-key/helpers.ts";

export { cloudfront, failure };

export type ProfileConfig =
  CreateFieldLevelEncryptionProfileInput["FieldLevelEncryptionProfileConfig"];
type Entity = NonNullable<ProfileConfig["EncryptionEntities"]["Items"]>[number];

// Retries a clean-up call while CloudFront throttles the account, which the
// other tests of the account share. Ignores a resource that doesn't exist.
export async function retrying(call: () => Promise<unknown>): Promise<void> {
  for (let attempt = 0; ; attempt++) {
    try {
      await call();
      return;
    } catch (error) {
      const code = (error as { name?: string }).name ?? "";
      if (code.startsWith("NoSuch")) return;
      if (attempt < 10 && code === "Throttling") {
        await sleep(2000);
        continue;
      }
      throw error;
    }
  }
}

/** Deletes a profile that a test created. Ignores one that doesn't exist. */
export async function destroyProfile(Id: string): Promise<void> {
  await retrying(async () => {
    const { ETag } = await sdk.getFieldLevelEncryptionProfile({ Id });
    await sdk.deleteFieldLevelEncryptionProfile({ Id, IfMatch: ETag });
  });
}

/**
 * Registers a beforeAll that creates a public key and an afterAll that deletes
 * it. The account allows only 10 public keys, which other tests share, so a
 * file makes only the keys it needs. Returns a function that gives the key's
 * ID once the beforeAll has run.
 */
export function publicKey(): () => string {
  let id: string | undefined;
  beforeAll(async () => {
    const { PublicKey } = await sdk.createPublicKey({
      PublicKeyConfig: keyConfig(),
    });
    id = PublicKey!.Id!;
  });
  // Runs after the afterAll of `profiles`, which Vitest runs in the reverse
  // order of registration, when `publicKey` is called first.
  afterAll(async () => {
    if (id) await destroyPublicKey(id);
  });
  return () => id!;
}

/** An encryption entity of `PublicKeyId` with the pattern `a`. */
export function entity(
  PublicKeyId: string,
  entry: Partial<Entity> = {},
): Entity {
  return {
    PublicKeyId,
    ProviderId: "bp-provider",
    FieldPatterns: { Quantity: 1, Items: ["a"] },
    ...entry,
  };
}

/** The config of a new profile of `PublicKeyId`, with a new Name and CallerReference. */
export function profileConfig(
  PublicKeyId: string,
  config: Partial<ProfileConfig> = {},
): ProfileConfig {
  return {
    Name: name("fle"),
    CallerReference: name("ref"),
    EncryptionEntities: { Quantity: 1, Items: [entity(PublicKeyId)] },
    ...config,
  };
}

/** The encryption entities of a profile of `PublicKeyId` with the `patterns`. */
export function withPatterns(PublicKeyId: string, patterns: string[]) {
  return {
    EncryptionEntities: {
      Quantity: 1,
      Items: [
        entity(PublicKeyId, {
          FieldPatterns: { Quantity: patterns.length, Items: patterns },
        }),
      ],
    },
  };
}

/**
 * Registers an afterAll that deletes every profile that the returned function
 * creates. The returned function creates a profile of the key that `key`
 * gives, from `profileConfig` and `config`, and returns
 * CreateFieldLevelEncryptionProfile's answer. `create.track(id)` registers a
 * profile that a test created itself.
 */
export function profiles(key: () => string) {
  const ids = new Set<string>();
  afterAll(async () => {
    for (const id of ids) await destroyProfile(id);
  });
  const create = async (config: Partial<ProfileConfig> = {}) => {
    const answer = await cloudfront.createFieldLevelEncryptionProfile({
      FieldLevelEncryptionProfileConfig: profileConfig(key(), config),
    });
    ids.add(answer.FieldLevelEncryptionProfile.Id);
    return answer;
  };
  create.track = (id: string) => ids.add(id);
  return create;
}

/** The profile as GetFieldLevelEncryptionProfile reads it, without $metadata. */
export async function read(Id: string) {
  const { $metadata, ...rest } =
    (await cloudfront.getFieldLevelEncryptionProfile({ Id })) as Awaited<
      ReturnType<typeof cloudfront.getFieldLevelEncryptionProfile>
    > & { $metadata?: unknown };
  return rest;
}

/**
 * Asserts that CreateFieldLevelEncryptionProfile of a new config with `change`,
 * and UpdateFieldLevelEncryptionProfile of `profileId` with its current config
 * and `change`, are both refused with an error of `entry` whose message is
 * `message`, or the messages of the create and the update when `message` is a
 * pair; that the create made no profile, and that the update left the
 * profile unchanged. A profile that CloudFront creates is tracked, so that it
 * is deleted.
 */
export async function refusedByBoth(
  create: ReturnType<typeof profiles>,
  key: string,
  profileId: string,
  change: Partial<ProfileConfig>,
  entry: { kind: string; code: string; status: number },
  message: string | readonly [string, string],
  Class: abstract new (...args: never[]) => Error = AwsInvalidInputError,
) {
  const [createMessage, updateMessage] =
    typeof message === "string" ? [message, message] : message;
  const created = await settle(
    cloudfront.createFieldLevelEncryptionProfile({
      FieldLevelEncryptionProfileConfig: profileConfig(key, change),
    }),
  );
  if (!(created instanceof Error)) {
    create.track(created.FieldLevelEncryptionProfile.Id);
  }
  expectError(created, Class, { ...entry, message: createMessage });
  expect((created as AwsError).message).toBe(createMessage);
  const before = await read(profileId);
  const updated = await failure(
    cloudfront.updateFieldLevelEncryptionProfile({
      Id: profileId,
      IfMatch: before.ETag!,
      FieldLevelEncryptionProfileConfig: {
        ...before.FieldLevelEncryptionProfile
          .FieldLevelEncryptionProfileConfig!,
        ...change,
      } as ProfileConfig,
    }),
  );
  expectError(updated, Class, { ...entry, message: updateMessage });
  expect(updated.message).toBe(updateMessage);
  expect(await read(profileId)).toEqual(before);
}

/** The value of `promise`, or the error that it threw. */
export async function settle<T>(promise: Promise<T>): Promise<T | Error> {
  try {
    return await promise;
  } catch (error) {
    return error as Error;
  }
}

// The blueprint's error entries that the tests check.
export const invalidArgument = {
  kind: "invalid input",
  code: "InvalidArgument",
  status: 400,
} as const;
export const profileNotFound = {
  kind: "not found",
  code: "NoSuchFieldLevelEncryptionProfile",
  status: 404,
} as const;
export const profileExists = {
  kind: "already exists",
  code: "FieldLevelEncryptionProfileAlreadyExists",
  status: 409,
  message:
    "The {property} that you are using to create a field level encryption profile is associated with another field level encryption profile in your account.",
} as const;
