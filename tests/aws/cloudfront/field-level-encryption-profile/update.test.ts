import { expect, test } from "vitest";
import {
  AwsAlreadyExistsError,
  AwsInvalidInputError,
  AwsPreconditionError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  cloudfront,
  entity,
  failure,
  profileExists,
  profiles,
  publicKey,
  read,
} from "./helpers.ts";

const key = publicKey();
const otherKey = publicKey();
const profile = profiles(key);

test("UpdateFieldLevelEncryptionProfile changes Name, Comment, the public key, ProviderId and the field patterns, keeps Id and CallerReference, answers a new ETag and a later LastModifiedTime, and the next reads return the change", async () => {
  const created = await profile({ Comment: "first" });
  const { Id, FieldLevelEncryptionProfileConfig: before } =
    created.FieldLevelEncryptionProfile;
  const change = {
    Name: `${before.Name}-2`,
    CallerReference: before.CallerReference,
    Comment: "second",
    EncryptionEntities: {
      Quantity: 1,
      Items: [
        entity(otherKey(), {
          ProviderId: "bp-other",
          FieldPatterns: { Quantity: 1, Items: ["z*"] },
        }),
      ],
    },
  };
  const updated = await cloudfront.updateFieldLevelEncryptionProfile({
    Id,
    IfMatch: created.ETag!,
    FieldLevelEncryptionProfileConfig: change,
  });
  expect(updated.FieldLevelEncryptionProfile.Id).toBe(Id);
  expect(
    updated.FieldLevelEncryptionProfile.FieldLevelEncryptionProfileConfig,
  ).toEqual(change);
  expect(updated.ETag).not.toBe(created.ETag);
  expect(
    updated.FieldLevelEncryptionProfile.LastModifiedTime.getTime(),
  ).toBeGreaterThan(
    created.FieldLevelEncryptionProfile.LastModifiedTime.getTime(),
  );
  expect(await read(Id)).toEqual({
    FieldLevelEncryptionProfile: updated.FieldLevelEncryptionProfile,
    ETag: updated.ETag,
  });
  const config = await cloudfront.getFieldLevelEncryptionProfileConfig({ Id });
  expect(config.FieldLevelEncryptionProfileConfig).toEqual(change);
  expect(config.ETag).toBe(updated.ETag);
});

test("UpdateFieldLevelEncryptionProfile without Comment removes it, and reads return Comment ''", async () => {
  const created = await profile({ Comment: "a comment" });
  const { Id, FieldLevelEncryptionProfileConfig } =
    created.FieldLevelEncryptionProfile;
  const { Comment, ...rest } = FieldLevelEncryptionProfileConfig;
  expect(Comment).toBe("a comment");
  const updated = await cloudfront.updateFieldLevelEncryptionProfile({
    Id,
    IfMatch: created.ETag!,
    FieldLevelEncryptionProfileConfig: rest,
  });
  expect(
    updated.FieldLevelEncryptionProfile.FieldLevelEncryptionProfileConfig
      .Comment,
  ).toBe("");
  expect(
    (await read(Id)).FieldLevelEncryptionProfile
      .FieldLevelEncryptionProfileConfig.Comment,
  ).toBe("");
});

test("UpdateFieldLevelEncryptionProfile with another CallerReference is refused with IllegalUpdate 'You cannot update the value of CallerReference.', and the profile is unchanged", async () => {
  const created = await profile();
  const { Id, FieldLevelEncryptionProfileConfig } =
    created.FieldLevelEncryptionProfile;
  const before = await read(Id);
  const error = await failure(
    cloudfront.updateFieldLevelEncryptionProfile({
      Id,
      IfMatch: created.ETag!,
      FieldLevelEncryptionProfileConfig: {
        ...FieldLevelEncryptionProfileConfig,
        CallerReference: `${FieldLevelEncryptionProfileConfig.CallerReference}-2`,
        Comment: "changed",
      },
    }),
  );
  expectError(error, AwsInvalidInputError, {
    kind: "invalid input",
    code: "IllegalUpdate",
    status: 400,
    message: "You cannot update the value of CallerReference.",
  });
  expect(await read(Id)).toEqual(before);
});

test("UpdateFieldLevelEncryptionProfile with the Name of another profile is refused with FieldLevelEncryptionProfileAlreadyExists, and the profile is unchanged", async () => {
  const first = await profile();
  const second = await profile();
  const { Id, FieldLevelEncryptionProfileConfig } =
    second.FieldLevelEncryptionProfile;
  const before = await read(Id);
  const error = await failure(
    cloudfront.updateFieldLevelEncryptionProfile({
      Id,
      IfMatch: second.ETag!,
      FieldLevelEncryptionProfileConfig: {
        ...FieldLevelEncryptionProfileConfig,
        Name: first.FieldLevelEncryptionProfile
          .FieldLevelEncryptionProfileConfig.Name,
      },
    }),
  );
  expectError(error, AwsAlreadyExistsError, profileExists);
  expect(error.message).toContain("The name that you are using");
  expect(await read(Id)).toEqual(before);
});

test("UpdateFieldLevelEncryptionProfile and DeleteFieldLevelEncryptionProfile without IfMatch, or with an IfMatch that isn't an ETag, are refused with InvalidIfMatchVersion, and with an earlier ETag of the profile with PreconditionFailed; the profile is unchanged", async () => {
  const created = await profile();
  const { Id, FieldLevelEncryptionProfileConfig } =
    created.FieldLevelEncryptionProfile;
  const changed = await cloudfront.updateFieldLevelEncryptionProfile({
    Id,
    IfMatch: created.ETag!,
    FieldLevelEncryptionProfileConfig: {
      ...FieldLevelEncryptionProfileConfig,
      Comment: "x",
    },
  });
  const before = await read(Id);
  const config = { ...FieldLevelEncryptionProfileConfig, Comment: "y" };
  for (const IfMatch of [undefined, "not-an-etag"]) {
    for (const call of [
      () =>
        cloudfront.updateFieldLevelEncryptionProfile({
          Id,
          IfMatch: IfMatch as never,
          FieldLevelEncryptionProfileConfig: config,
        }),
      () =>
        cloudfront.deleteFieldLevelEncryptionProfile({
          Id,
          IfMatch: IfMatch as never,
        }),
    ]) {
      expectError(await failure(call()), AwsInvalidInputError, {
        kind: "invalid input",
        code: "InvalidIfMatchVersion",
        status: 400,
        message:
          "The If-Match version is missing or not valid for the resource.",
      });
    }
  }
  expect(changed.ETag).not.toBe(created.ETag);
  for (const call of [
    () =>
      cloudfront.updateFieldLevelEncryptionProfile({
        Id,
        IfMatch: created.ETag!,
        FieldLevelEncryptionProfileConfig: config,
      }),
    () =>
      cloudfront.deleteFieldLevelEncryptionProfile({
        Id,
        IfMatch: created.ETag!,
      }),
  ]) {
    expectError(await failure(call()), AwsPreconditionError, {
      kind: "refused",
      code: "PreconditionFailed",
      status: 412,
      message:
        "The request failed because it didn't meet the preconditions in one or more request-header fields.",
    });
  }
  expect(await read(Id)).toEqual(before);
});
