import { expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { name } from "../helpers.ts";
import { expectError } from "../../../helpers.ts";
import {
  cloudfront,
  configs,
  contentType,
  contentTypes,
  invalidArgument,
  profiles,
  queryArgs,
  read,
  settle,
} from "./helpers.ts";

const profile = profiles(2);
const config = configs(profile);

// The content type profile that CloudFront stores when a request has none.
const defaultContentType = {
  ForwardWhenContentTypeIsUnknown: false,
  ContentTypeProfiles: {
    Quantity: 1,
    Items: [
      {
        Format: "URLEncoded",
        ContentType: "application/x-www-form-urlencoded",
        ProfileId: "",
      },
    ],
  },
};

test("CreateFieldLevelEncryptionConfig answers the config's Id, LastModifiedTime, ETag, Location and config, and GetFieldLevelEncryption, GetFieldLevelEncryptionConfig and ListFieldLevelEncryptionConfigs read it at once; the list entry has no CallerReference", async () => {
  const [P] = profile();
  const sent = {
    Comment: "bp comment",
    QueryArgProfileConfig: queryArgs(
      [{ QueryArg: "card", ProfileId: P! }],
      true,
    ),
    ContentTypeProfileConfig: contentTypes([contentType(P)], true),
  };
  const before = Date.now();
  const created = await config(sent);
  const { Id, LastModifiedTime, FieldLevelEncryptionConfig } =
    created.FieldLevelEncryption;
  expect(Id).toMatch(/^[A-Z0-9]+$/);
  expect(LastModifiedTime.getTime()).toBeGreaterThan(before - 60_000);
  expect(created.ETag).toMatch(/^[A-Z0-9]+$/);
  expect(created.Location).toBe(
    `https://cloudfront.amazonaws.com/2020-05-31/field-level-encryption/${Id}`,
  );
  expect(FieldLevelEncryptionConfig).toEqual({
    CallerReference: expect.any(String),
    ...sent,
  });

  const got = await read(Id);
  expect(got).toEqual({
    FieldLevelEncryption: created.FieldLevelEncryption,
    ETag: created.ETag,
  });
  const gotConfig = await cloudfront.getFieldLevelEncryptionConfig({ Id });
  expect(gotConfig.FieldLevelEncryptionConfig).toEqual(
    FieldLevelEncryptionConfig,
  );
  expect(gotConfig.ETag).toBe(created.ETag);

  const { FieldLevelEncryptionList } =
    await cloudfront.listFieldLevelEncryptionConfigs({});
  const entry = FieldLevelEncryptionList.Items!.find((item) => item.Id === Id);
  expect(entry).toEqual({
    Id,
    LastModifiedTime,
    ...sent,
  });
});

test("two new configs answer the same ETag", async () => {
  const first = await config();
  const second = await config();
  expect(first.FieldLevelEncryption.Id).not.toBe(
    second.FieldLevelEncryption.Id,
  );
  expect(second.ETag).toBe(first.ETag);
});

test("a config created without Comment and QueryArgProfileConfig is read with Comment '' and a QueryArgProfileConfig of ForwardWhenQueryArgProfileIsUnknown false and no query arg profiles", async () => {
  const [P] = profile();
  const created = await config({
    QueryArgProfileConfig: undefined,
    ContentTypeProfileConfig: contentTypes([contentType(P)]),
  });
  for (const answer of [
    created.FieldLevelEncryption.FieldLevelEncryptionConfig,
    (await read(created.FieldLevelEncryption.Id)).FieldLevelEncryption
      .FieldLevelEncryptionConfig,
  ]) {
    expect(answer.Comment).toBe("");
    expect(answer.QueryArgProfileConfig).toEqual({
      ForwardWhenQueryArgProfileIsUnknown: false,
      QueryArgProfiles: { Quantity: 0, Items: [] },
    });
  }
});

test("a config created without ContentTypeProfileConfig, without content type profiles, or with a content type profile without ProfileId is read with one content type profile of URLEncoded, application/x-www-form-urlencoded and ProfileId ''", async () => {
  const [P] = profile();
  const QueryArgProfileConfig = queryArgs([{ QueryArg: "q", ProfileId: P! }]);
  for (const ContentTypeProfileConfig of [
    undefined,
    { ForwardWhenContentTypeIsUnknown: false },
    contentTypes([]),
    contentTypes([contentType()]),
  ]) {
    const created = await config({
      QueryArgProfileConfig,
      ContentTypeProfileConfig,
    });
    expect(
      created.FieldLevelEncryption.FieldLevelEncryptionConfig
        .ContentTypeProfileConfig,
    ).toEqual(defaultContentType);
    expect(
      (await read(created.FieldLevelEncryption.Id)).FieldLevelEncryption
        .FieldLevelEncryptionConfig.ContentTypeProfileConfig,
    ).toEqual(defaultContentType);
  }
});

test("a read can reorder query arg profiles, identical entries are stored once, query args that differ only in case stay distinct, and the same query arg with different profiles is refused with InvalidArgument", async () => {
  const [P, otherProfile] = profile();
  const items = ["q0", "q1", "q2", "q3", "q4"].map((QueryArg) => ({
    QueryArg,
    ProfileId: P!,
  }));
  const created = await config({ QueryArgProfileConfig: queryArgs(items) });
  const read1 = (await read(created.FieldLevelEncryption.Id))
    .FieldLevelEncryption.FieldLevelEncryptionConfig.QueryArgProfileConfig!;
  expect(read1.QueryArgProfiles!.Quantity).toBe(5);
  expect(read1.QueryArgProfiles!.Items).toHaveLength(items.length);
  expect(read1.QueryArgProfiles!.Items).toEqual(expect.arrayContaining(items));
  expect(read1.QueryArgProfiles!.Items!.map((i) => i.QueryArg)).not.toEqual([
    "q0",
    "q1",
    "q2",
    "q3",
    "q4",
  ]);

  const twice = await config({
    QueryArgProfileConfig: queryArgs([
      { QueryArg: "q", ProfileId: P! },
      { QueryArg: "q", ProfileId: P! },
    ]),
  });
  expect(
    (await read(twice.FieldLevelEncryption.Id)).FieldLevelEncryption
      .FieldLevelEncryptionConfig.QueryArgProfileConfig,
  ).toEqual(queryArgs([{ QueryArg: "q", ProfileId: P! }]));

  const cased = await config({
    QueryArgProfileConfig: queryArgs([
      { QueryArg: "q", ProfileId: P! },
      { QueryArg: "Q", ProfileId: P! },
    ]),
  });
  const casedItems = (await read(cased.FieldLevelEncryption.Id))
    .FieldLevelEncryption.FieldLevelEncryptionConfig.QueryArgProfileConfig!
    .QueryArgProfiles!;
  expect(casedItems.Quantity).toBe(2);
  expect(casedItems.Items!.map((i) => i.QueryArg).sort()).toEqual(["Q", "q"]);

  const error = await settle(
    cloudfront.createFieldLevelEncryptionConfig({
      FieldLevelEncryptionConfig: {
        CallerReference: name("ref"),
        QueryArgProfileConfig: queryArgs([
          { QueryArg: "q", ProfileId: P! },
          { QueryArg: "q", ProfileId: otherProfile! },
        ]),
      },
    }),
  );
  if (!(error instanceof Error)) config.track(error.FieldLevelEncryption.Id);
  expectError(error, AwsInvalidInputError, invalidArgument);
  expect(error).toHaveProperty(
    "message",
    "The parameter QueryArgProfile:queryArg should be unique within a FieldLevelEncryptionConfig.",
  );
});

test("a ContentType of application/x-www-form-urlencoded in another case is accepted and read as it was sent", async () => {
  const [P] = profile();
  const ContentTypeProfileConfig = contentTypes([
    contentType(P, { ContentType: "Application/X-WWW-Form-Urlencoded" }),
  ]);
  const created = await config({ ContentTypeProfileConfig });
  expect(
    (await read(created.FieldLevelEncryption.Id)).FieldLevelEncryption
      .FieldLevelEncryptionConfig.ContentTypeProfileConfig,
  ).toEqual(ContentTypeProfileConfig);
});
