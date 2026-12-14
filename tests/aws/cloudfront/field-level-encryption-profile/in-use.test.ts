import { expect, test } from "vitest";
import { AwsPreconditionError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { name } from "../helpers.ts";
import {
  cloudfront,
  failure,
  profiles,
  publicKey,
  read,
  retrying,
} from "./helpers.ts";

const key = publicKey();
const profile = profiles(key);

test("DeleteFieldLevelEncryptionProfile of a profile that a field-level encryption config names is refused with FieldLevelEncryptionProfileInUse, the profile stays, and UpdateFieldLevelEncryptionProfile still changes it", async () => {
  const created = await profile();
  const { Id, FieldLevelEncryptionProfileConfig } =
    created.FieldLevelEncryptionProfile;
  const { FieldLevelEncryption } =
    await cloudfront.createFieldLevelEncryptionConfig({
      FieldLevelEncryptionConfig: {
        CallerReference: name("ref"),
        ContentTypeProfileConfig: {
          ForwardWhenContentTypeIsUnknown: false,
          ContentTypeProfiles: {
            Quantity: 1,
            Items: [
              {
                Format: "URLEncoded",
                ContentType: "application/x-www-form-urlencoded",
                ProfileId: Id,
              },
            ],
          },
        },
      },
    });
  const configId = FieldLevelEncryption!.Id!;
  try {
    const error = await failure(
      cloudfront.deleteFieldLevelEncryptionProfile({
        Id,
        IfMatch: created.ETag!,
      }),
    );
    expectError(error, AwsPreconditionError, {
      kind: "refused",
      code: "FieldLevelEncryptionProfileInUse",
      status: 409,
      message:
        "The field level encryption profile is currently associated with a field level encryption config. Please disassociate the profile before deleting.",
    });
    expect((await read(Id)).ETag).toBe(created.ETag);
    const updated = await cloudfront.updateFieldLevelEncryptionProfile({
      Id,
      IfMatch: created.ETag!,
      FieldLevelEncryptionProfileConfig: {
        ...FieldLevelEncryptionProfileConfig,
        Comment: "in use",
      },
    });
    expect(
      updated.FieldLevelEncryptionProfile.FieldLevelEncryptionProfileConfig
        .Comment,
    ).toBe("in use");
  } finally {
    await retrying(async () => {
      const { ETag } = await cloudfront.getFieldLevelEncryption({
        Id: configId,
      });
      await cloudfront.deleteFieldLevelEncryptionConfig({
        Id: configId,
        IfMatch: ETag,
      });
    });
  }
});

test("DeletePublicKey of a public key that a profile names is refused with PublicKeyInUse, and the key stays", async () => {
  await profile();
  const { ETag } = await cloudfront.getPublicKey({ Id: key() });
  expectError(
    await failure(cloudfront.deletePublicKey({ Id: key(), IfMatch: ETag })),
    AwsPreconditionError,
    {
      kind: "refused",
      code: "PublicKeyInUse",
      status: 409,
      message:
        "The Cloudfront public key is currently associated with either Key Group or a field level encryption profile. Please disassociate the key before deleting.",
    },
  );
  expect((await cloudfront.getPublicKey({ Id: key() })).ETag).toBe(ETag);
});
