import { expect, test } from "vitest";
import { AwsAlreadyExistsError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { name } from "../helpers.ts";
import {
  cloudfront,
  destroyProfile,
  entity,
  failure,
  profileExists,
  profiles,
  publicKey,
  read,
} from "./helpers.ts";

const key = publicKey();
const profile = profiles(key);

test("CreateFieldLevelEncryptionProfile with the Name of a profile is refused with FieldLevelEncryptionProfileAlreadyExists, with the same or a different input, and the profile is unchanged", async () => {
  const created = await profile();
  const { Id, FieldLevelEncryptionProfileConfig } =
    created.FieldLevelEncryptionProfile;
  const before = await read(Id);
  for (const config of [
    FieldLevelEncryptionProfileConfig,
    { ...FieldLevelEncryptionProfileConfig, CallerReference: name("ref") },
    {
      ...FieldLevelEncryptionProfileConfig,
      CallerReference: name("ref"),
      Comment: "other",
      EncryptionEntities: {
        Quantity: 1,
        Items: [
          entity(key(), { FieldPatterns: { Quantity: 1, Items: ["z"] } }),
        ],
      },
    },
  ]) {
    const error = await failure(
      cloudfront.createFieldLevelEncryptionProfile({
        FieldLevelEncryptionProfileConfig: config,
      }),
    );
    expectError(error, AwsAlreadyExistsError, profileExists);
    expect(error.message).toBe(
      "The name that you are using to create a field level encryption profile is associated with another field level encryption profile in your account.",
    );
  }
  expect(await read(Id)).toEqual(before);
});

test("CreateFieldLevelEncryptionProfile with the CallerReference of a profile and a new Name is refused with FieldLevelEncryptionProfileAlreadyExists of the caller reference", async () => {
  const created = await profile();
  const { FieldLevelEncryptionProfileConfig } =
    created.FieldLevelEncryptionProfile;
  const error = await failure(
    cloudfront.createFieldLevelEncryptionProfile({
      FieldLevelEncryptionProfileConfig: {
        ...FieldLevelEncryptionProfileConfig,
        Name: name("fle"),
      },
    }),
  );
  expectError(error, AwsAlreadyExistsError, profileExists);
  expect(error.message).toBe(
    "The caller reference that you are using to create a field level encryption profile is associated with another field level encryption profile in your account.",
  );
});

test("the Name and CallerReference of a deleted profile can be used again at once", async () => {
  const created = await profile();
  const { Id, FieldLevelEncryptionProfileConfig } =
    created.FieldLevelEncryptionProfile;
  await cloudfront.deleteFieldLevelEncryptionProfile({
    Id,
    IfMatch: created.ETag!,
  });
  const again = await cloudfront.createFieldLevelEncryptionProfile({
    FieldLevelEncryptionProfileConfig,
  });
  profile.track(again.FieldLevelEncryptionProfile.Id);
  expect(again.FieldLevelEncryptionProfile.Id).not.toBe(Id);
  expect(
    again.FieldLevelEncryptionProfile.FieldLevelEncryptionProfileConfig,
  ).toEqual(FieldLevelEncryptionProfileConfig);
  await destroyProfile(again.FieldLevelEncryptionProfile.Id);
});
