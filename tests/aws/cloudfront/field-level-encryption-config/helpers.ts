import { afterAll, afterEach, beforeAll, expect } from "vitest";
import {
  AwsInvalidInputError,
  type AwsError,
  type CreateFieldLevelEncryptionConfigInput,
  type UpdateFieldLevelEncryptionConfigInput,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { name, sdk } from "../helpers.ts";
import {
  cloudfront,
  destroyProfile,
  failure,
  profileConfig,
  publicKey,
  retrying,
  settle,
} from "../field-level-encryption-profile/helpers.ts";

export { cloudfront, failure, settle };

export type Config =
  CreateFieldLevelEncryptionConfigInput["FieldLevelEncryptionConfig"];
type QueryArgProfile = NonNullable<
  NonNullable<
    NonNullable<Config["QueryArgProfileConfig"]>["QueryArgProfiles"]
  >["Items"]
>[number];
type ContentTypeProfile = NonNullable<
  NonNullable<
    NonNullable<Config["ContentTypeProfileConfig"]>["ContentTypeProfiles"]
  >["Items"]
>[number];

/**
 * Registers a beforeAll that creates a public key and `count` profiles of it,
 * and an afterAll that deletes them. The account allows only 10 public keys,
 * which other tests share, so a file makes one. Returns a function that gives
 * the profiles' IDs once the beforeAll has run. Call it before `configs`, so
 * that the configs are deleted first.
 */
export function profiles(count = 1): () => string[] {
  const key = publicKey();
  const ids: string[] = [];
  beforeAll(async () => {
    for (let i = 0; i < count; i++) {
      const { FieldLevelEncryptionProfile } =
        await sdk.createFieldLevelEncryptionProfile({
          FieldLevelEncryptionProfileConfig: profileConfig(key()) as never,
        });
      ids.push(FieldLevelEncryptionProfile!.Id!);
    }
  });
  afterAll(async () => {
    for (const id of ids) await destroyProfile(id);
  });
  return () => ids;
}

/** Deletes a config that a test created. Ignores one that doesn't exist. */
export async function destroyConfig(Id: string): Promise<void> {
  await retrying(async () => {
    const { ETag } = await sdk.getFieldLevelEncryption({ Id });
    await sdk.deleteFieldLevelEncryptionConfig({ Id, IfMatch: ETag });
  });
}

/**
 * UpdateFieldLevelEncryptionConfig through the client, with a config of any
 * shape: a read's answer, which has each member that the update needs though
 * its type leaves some optional, or a request that the test expects CloudFront
 * to refuse.
 */
export function update(input: {
  Id: string;
  IfMatch?: string;
  FieldLevelEncryptionConfig: object;
}) {
  return cloudfront.updateFieldLevelEncryptionConfig(
    input as UpdateFieldLevelEncryptionConfigInput,
  );
}

/** A QueryArgProfileConfig with the entries. */
export function queryArgs(
  Items: QueryArgProfile[],
  ForwardWhenQueryArgProfileIsUnknown = false,
): NonNullable<Config["QueryArgProfileConfig"]> {
  return {
    ForwardWhenQueryArgProfileIsUnknown,
    QueryArgProfiles: { Quantity: Items.length, Items },
  };
}

/** A content type profile of the form body, with the profile when it is given. */
export function contentType(
  ProfileId?: string,
  entry: Partial<ContentTypeProfile> = {},
): ContentTypeProfile {
  return {
    Format: "URLEncoded",
    ContentType: "application/x-www-form-urlencoded",
    ...(ProfileId === undefined ? {} : { ProfileId }),
    ...entry,
  };
}

/** A ContentTypeProfileConfig with the entries. */
export function contentTypes(
  Items: ContentTypeProfile[],
  ForwardWhenContentTypeIsUnknown = false,
): NonNullable<Config["ContentTypeProfileConfig"]> {
  return {
    ForwardWhenContentTypeIsUnknown,
    ContentTypeProfiles: { Quantity: Items.length, Items },
  };
}

/**
 * The config of a new config, with a new CallerReference and, unless `config`
 * says otherwise, a content type profile of `ProfileId` and no query arg
 * profiles.
 */
export function configOf(
  ProfileId: string,
  config: Partial<Config> = {},
): Config {
  return {
    CallerReference: name("ref"),
    QueryArgProfileConfig: queryArgs([]),
    ContentTypeProfileConfig: contentTypes([contentType(ProfileId)]),
    ...config,
  };
}

/**
 * Registers an afterEach that deletes every config that the returned function
 * created in the test, since the account allows only 10 configs. The returned function creates a config from `configOf` with the
 * first profile that `profile` gives, and returns
 * CreateFieldLevelEncryptionConfig's answer. `create.track(id)` registers a
 * config that a test created itself.
 */
export function configs(profile: () => string[]) {
  const ids = new Set<string>();
  afterEach(async () => {
    for (const id of ids) await destroyConfig(id);
    ids.clear();
  });
  const create = async (config: Partial<Config> = {}) => {
    const answer = await cloudfront.createFieldLevelEncryptionConfig({
      FieldLevelEncryptionConfig: configOf(profile()[0]!, config),
    });
    ids.add(answer.FieldLevelEncryption.Id);
    return answer;
  };
  create.track = (id: string) => ids.add(id);
  return create;
}

/** The config as GetFieldLevelEncryption reads it, without $metadata. */
export async function read(Id: string) {
  const { $metadata, ...rest } = (await cloudfront.getFieldLevelEncryption({
    Id,
  })) as Awaited<ReturnType<typeof cloudfront.getFieldLevelEncryption>> & {
    $metadata?: unknown;
  };
  return rest;
}

/**
 * Asserts that CreateFieldLevelEncryptionConfig of `configOf(profileId)` with
 * `change`, and UpdateFieldLevelEncryptionConfig of `configId` with its current
 * config and `change`, are both refused with an error of `entry` whose message
 * is `message`, or matches it when it is a RegExp; that the create made no
 * config, and that the update left the config unchanged. A config that
 * CloudFront creates is tracked, so that it is deleted.
 */
export async function refusedByBoth(
  create: ReturnType<typeof configs>,
  profileId: string,
  configId: string,
  change: Partial<Config>,
  entry: { kind: string; code: string; status: number },
  message: string | RegExp,
  Class: abstract new (...args: never[]) => Error = AwsInvalidInputError,
) {
  const check = (error: unknown) => {
    expectError(error, Class, entry);
    if (typeof message === "string") {
      expect((error as AwsError).message).toBe(message);
    } else {
      expect((error as AwsError).message).toMatch(message);
    }
  };
  const created = await settle(
    cloudfront.createFieldLevelEncryptionConfig({
      FieldLevelEncryptionConfig: configOf(profileId, change),
    }),
  );
  if (!(created instanceof Error))
    create.track(created.FieldLevelEncryption.Id);
  check(created);
  const before = await read(configId);
  const updated = await failure(
    update({
      Id: configId,
      IfMatch: before.ETag!,
      FieldLevelEncryptionConfig: {
        ...before.FieldLevelEncryption.FieldLevelEncryptionConfig,
        ...change,
      },
    }),
  );
  check(updated);
  expect(await read(configId)).toEqual(before);
}

// The blueprint's error entries that the tests check.
export const invalidArgument = {
  kind: "invalid input",
  code: "InvalidArgument",
  status: 400,
} as const;
export const malformed = {
  kind: "invalid input",
  code: "MalformedXML",
  status: 400,
} as const;
export const illegalUpdate = {
  kind: "invalid input",
  code: "IllegalUpdate",
  status: 400,
} as const;
export const configNotFound = {
  kind: "not found",
  code: "NoSuchFieldLevelEncryptionConfig",
  status: 404,
} as const;
