import { setTimeout as sleep } from "node:timers/promises";
import { expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsPreconditionError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  cloudfront,
  configs,
  contentType,
  contentTypes,
  failure,
  illegalUpdate,
  invalidArgument,
  profiles,
  queryArgs,
  read,
  update,
} from "./helpers.ts";

const profile = profiles(2);
const config = configs(profile);

test("UpdateFieldLevelEncryptionConfig replaces Comment, the query arg profiles, the content type profile and both Forward flags, keeps Id and CallerReference, answers a new ETag and a later LastModifiedTime, and the next reads return the change", async () => {
  const [P1, P2] = profile() as [string, string];
  const created = await config({
    Comment: "first",
    QueryArgProfileConfig: queryArgs([
      { QueryArg: "a", ProfileId: P1 },
      { QueryArg: "b", ProfileId: P1 },
    ]),
    ContentTypeProfileConfig: contentTypes([contentType(P1)]),
  });
  const { Id, LastModifiedTime, FieldLevelEncryptionConfig } =
    created.FieldLevelEncryption;
  await sleep(1000);
  const change = {
    CallerReference: FieldLevelEncryptionConfig.CallerReference,
    Comment: "second",
    QueryArgProfileConfig: queryArgs([{ QueryArg: "c", ProfileId: P2 }], true),
    ContentTypeProfileConfig: contentTypes([contentType(P2)], true),
  };
  const updated = await update({
    Id,
    IfMatch: created.ETag,
    FieldLevelEncryptionConfig: change,
  });
  expect(updated.FieldLevelEncryption.Id).toBe(Id);
  expect(updated.FieldLevelEncryption.FieldLevelEncryptionConfig).toEqual(
    change,
  );
  expect(updated.ETag).not.toBe(created.ETag);
  expect(
    updated.FieldLevelEncryption.LastModifiedTime.getTime(),
  ).toBeGreaterThan(LastModifiedTime.getTime());
  const got = await read(Id);
  expect(got.FieldLevelEncryption).toEqual(updated.FieldLevelEncryption);
  expect(got.ETag).toBe(updated.ETag);
  expect(
    (await cloudfront.getFieldLevelEncryptionConfig({ Id }))
      .FieldLevelEncryptionConfig,
  ).toEqual(change);
});

test("UpdateFieldLevelEncryptionConfig without Comment removes it, and reads return Comment ''", async () => {
  const created = await config({ Comment: "to remove" });
  const { Id, FieldLevelEncryptionConfig } = created.FieldLevelEncryption;
  const { Comment, ...rest } = FieldLevelEncryptionConfig;
  const updated = await update({
    Id,
    IfMatch: created.ETag,
    FieldLevelEncryptionConfig: rest,
  });
  expect(updated.FieldLevelEncryption.FieldLevelEncryptionConfig.Comment).toBe(
    "",
  );
  expect(
    (await read(Id)).FieldLevelEncryption.FieldLevelEncryptionConfig.Comment,
  ).toBe("");
});

test("UpdateFieldLevelEncryptionConfig without QueryArgProfileConfig or its QueryArgProfiles, or without ContentTypeProfileConfig or its ContentTypeProfiles, is refused with IllegalUpdate, and the config is unchanged", async () => {
  const [P1] = profile() as [string];
  const created = await config({
    QueryArgProfileConfig: queryArgs([{ QueryArg: "a", ProfileId: P1 }]),
  });
  const { Id, FieldLevelEncryptionConfig } = created.FieldLevelEncryption;
  const before = await read(Id);
  const { QueryArgProfileConfig, ContentTypeProfileConfig, ...base } =
    FieldLevelEncryptionConfig;
  for (const [request, message] of [
    [
      { ...base, ContentTypeProfileConfig },
      "QueryArgProfileConfig is required for updates",
    ],
    [
      { ...base, QueryArgProfileConfig },
      "ContentTypeProfileConfig is required for updates",
    ],
    [
      {
        ...base,
        QueryArgProfileConfig,
        ContentTypeProfileConfig: { ForwardWhenContentTypeIsUnknown: false },
      },
      "ContentTypeProfiles is required for updates",
    ],
    [
      {
        ...base,
        QueryArgProfileConfig: { ForwardWhenQueryArgProfileIsUnknown: false },
        ContentTypeProfileConfig,
      },
      "QueryArgProfiles is required for updates",
    ],
  ] as const) {
    const error = await failure(
      update({
        Id,
        IfMatch: created.ETag,
        FieldLevelEncryptionConfig: request as never,
      }),
    );
    expectError(error, AwsInvalidInputError, illegalUpdate);
    expect(error.message).toBe(message);
  }
  expect(await read(Id)).toEqual(before);
});

test("UpdateFieldLevelEncryptionConfig with another CallerReference is refused with IllegalUpdate 'You cannot update the value of CallerReference.', and the config is unchanged", async () => {
  const created = await config();
  const { Id, FieldLevelEncryptionConfig } = created.FieldLevelEncryption;
  const before = await read(Id);
  const error = await failure(
    update({
      Id,
      IfMatch: created.ETag,
      FieldLevelEncryptionConfig: {
        ...FieldLevelEncryptionConfig,
        CallerReference: `${FieldLevelEncryptionConfig.CallerReference}-other`,
      },
    }),
  );
  expectError(error, AwsInvalidInputError, illegalUpdate);
  expect(error.message).toBe("You cannot update the value of CallerReference.");
  expect(await read(Id)).toEqual(before);
});

test("UpdateFieldLevelEncryptionConfig refuses a content type profile without ProfileId with InvalidArgument, and takes ProfileId '' or no content type profiles as the content type profile without a profile", async () => {
  const [P1] = profile() as [string];
  const created = await config({
    QueryArgProfileConfig: queryArgs([{ QueryArg: "a", ProfileId: P1 }]),
  });
  const { Id, FieldLevelEncryptionConfig } = created.FieldLevelEncryption;
  const before = await read(Id);
  const error = await failure(
    update({
      Id,
      IfMatch: before.ETag!,
      FieldLevelEncryptionConfig: {
        ...FieldLevelEncryptionConfig,
        ContentTypeProfileConfig: contentTypes([contentType()]),
      } as never,
    }),
  );
  expectError(error, AwsInvalidInputError, invalidArgument);
  expect(error.message).toBe(
    "The parameter FieldLevelEncryption profile id in content type profile config is required.",
  );
  expect(await read(Id)).toEqual(before);

  const withoutProfile = contentTypes([contentType("")]);
  for (const ContentTypeProfileConfig of [
    contentTypes([contentType("")]),
    contentTypes([]),
  ]) {
    const { ETag } = await read(Id);
    const updated = await update({
      Id,
      IfMatch: ETag!,
      FieldLevelEncryptionConfig: {
        ...FieldLevelEncryptionConfig,
        ContentTypeProfileConfig,
      },
    });
    expect(
      updated.FieldLevelEncryption.FieldLevelEncryptionConfig
        .ContentTypeProfileConfig,
    ).toEqual(withoutProfile);
    expect(
      (await read(Id)).FieldLevelEncryption.FieldLevelEncryptionConfig
        .ContentTypeProfileConfig,
    ).toEqual(withoutProfile);
    // Back to a content type profile with a profile.
    await update({
      Id,
      IfMatch: updated.ETag,
      FieldLevelEncryptionConfig,
    });
  }
});

test("UpdateFieldLevelEncryptionConfig and DeleteFieldLevelEncryptionConfig without IfMatch, or with an IfMatch that isn't an ETag, are refused with InvalidIfMatchVersion, and with an earlier ETag of the config with PreconditionFailed; the config is unchanged", async () => {
  const created = await config({ Comment: "first" });
  const { Id, FieldLevelEncryptionConfig } = created.FieldLevelEncryption;
  const updated = await update({
    Id,
    IfMatch: created.ETag,
    FieldLevelEncryptionConfig: {
      ...FieldLevelEncryptionConfig,
      Comment: "second",
    },
  });
  const before = await read(Id);
  expect(before.ETag).toBe(updated.ETag);
  const change = { ...FieldLevelEncryptionConfig, Comment: "third" };
  for (const IfMatch of [undefined, "not-an-etag"]) {
    for (const call of [
      () =>
        update({
          Id,
          IfMatch,
          FieldLevelEncryptionConfig: change,
        } as never),
      () =>
        cloudfront.deleteFieldLevelEncryptionConfig({ Id, IfMatch } as never),
    ]) {
      const error = await failure(call());
      expectError(error, AwsInvalidInputError, {
        kind: "invalid input",
        code: "InvalidIfMatchVersion",
        status: 400,
        message:
          "The If-Match version is missing or not valid for the resource.",
      });
    }
  }
  for (const call of [
    () =>
      update({
        Id,
        IfMatch: created.ETag,
        FieldLevelEncryptionConfig: change,
      }),
    () =>
      cloudfront.deleteFieldLevelEncryptionConfig({
        Id,
        IfMatch: created.ETag,
      }),
  ]) {
    const error = await failure(call());
    expectError(error, AwsPreconditionError, {
      kind: "refused",
      code: "PreconditionFailed",
      status: 412,
      message:
        "The request failed because it didn't meet the preconditions in one or more request-header fields.",
    });
  }
  expect(await read(Id)).toEqual(before);
});
