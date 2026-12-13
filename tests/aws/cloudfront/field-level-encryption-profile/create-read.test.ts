import { expect, test } from "vitest";
import {
  cloudfront,
  entity,
  profiles,
  publicKey,
  read,
  withPatterns,
} from "./helpers.ts";

const key = publicKey();
const profile = profiles(key);

test("CreateFieldLevelEncryptionProfile answers the profile's Id, LastModifiedTime, ETag and config, and GetFieldLevelEncryptionProfile, GetFieldLevelEncryptionProfileConfig and ListFieldLevelEncryptionProfiles read it at once; the list entry has no CallerReference", async () => {
  const config = {
    Comment: "a comment",
    EncryptionEntities: {
      Quantity: 1,
      Items: [
        entity(key(), {
          ProviderId: "bp:provider_1-a",
          FieldPatterns: { Quantity: 1, Items: ["card[0].number*"] },
        }),
      ],
    },
  };
  const created = await profile(config);
  const { Id, LastModifiedTime, FieldLevelEncryptionProfileConfig } =
    created.FieldLevelEncryptionProfile;
  expect(Id).toMatch(/^[A-Z0-9]+$/);
  expect(LastModifiedTime).toBeInstanceOf(Date);
  expect(created.ETag).toMatch(/^E[A-Z0-9]+$/);
  expect(created.Location).toBe(
    `https://cloudfront.amazonaws.com/2020-05-31/field-level-encryption-profile/${Id}`,
  );
  expect(FieldLevelEncryptionProfileConfig).toEqual({
    Name: expect.stringMatching(/^bp-fle-/),
    CallerReference: expect.stringMatching(/^bp-ref-/),
    ...config,
  });

  expect(await read(Id)).toEqual({
    FieldLevelEncryptionProfile: created.FieldLevelEncryptionProfile,
    ETag: created.ETag,
  });
  const { $metadata, ...configAnswer } =
    (await cloudfront.getFieldLevelEncryptionProfileConfig({
      Id,
    })) as never as {
      $metadata: unknown;
    } & Record<string, unknown>;
  expect(configAnswer).toEqual({
    FieldLevelEncryptionProfileConfig,
    ETag: created.ETag,
  });

  const entries = [];
  let Marker: string | undefined;
  do {
    const page = await cloudfront.listFieldLevelEncryptionProfiles({ Marker });
    entries.push(...(page.FieldLevelEncryptionProfileList.Items ?? []));
    Marker = page.FieldLevelEncryptionProfileList.NextMarker;
  } while (Marker);
  expect(entries.find((entry) => entry.Id === Id)).toEqual({
    Id,
    LastModifiedTime,
    Name: FieldLevelEncryptionProfileConfig.Name,
    Comment: config.Comment,
    EncryptionEntities: config.EncryptionEntities,
  });
});

test("a profile created without Comment is read with Comment ''", async () => {
  const created = await profile();
  const { Id } = created.FieldLevelEncryptionProfile;
  expect(
    created.FieldLevelEncryptionProfile.FieldLevelEncryptionProfileConfig
      .Comment,
  ).toBe("");
  const read1 = await read(Id);
  expect(
    read1.FieldLevelEncryptionProfile.FieldLevelEncryptionProfileConfig.Comment,
  ).toBe("");
  const config = await cloudfront.getFieldLevelEncryptionProfileConfig({ Id });
  expect(config.FieldLevelEncryptionProfileConfig.Comment).toBe("");
});

test("reads return the field patterns in no fixed order, a pattern sent twice once, and patterns that differ only in case as two", async () => {
  // The patterns in an order that the reads don't keep.
  const patterns = ["a", "b*", "f7", "f6", "f5", "f4", "f3", "f2"];
  const created = await profile(withPatterns(key(), patterns));
  const { Id } = created.FieldLevelEncryptionProfile;
  const returned = (await read(Id)).FieldLevelEncryptionProfile
    .FieldLevelEncryptionProfileConfig.EncryptionEntities.Items![0]!
    .FieldPatterns!;
  expect([...returned.Items!].sort()).toEqual([...patterns].sort());
  expect(returned.Items).not.toEqual(patterns);

  const twice = await profile(withPatterns(key(), ["a", "a", "B", "b"]));
  for (const answer of [
    twice.FieldLevelEncryptionProfile,
    (await read(twice.FieldLevelEncryptionProfile.Id))
      .FieldLevelEncryptionProfile,
  ]) {
    const { FieldPatterns } =
      answer.FieldLevelEncryptionProfileConfig.EncryptionEntities.Items![0]!;
    expect(FieldPatterns!.Quantity).toBe(3);
    expect([...FieldPatterns!.Items!].sort()).toEqual(["B", "a", "b"]);
  }
});

test("two new profiles answer the same ETag", async () => {
  const first = await profile();
  const second = await profile();
  expect(second.FieldLevelEncryptionProfile.Id).not.toBe(
    first.FieldLevelEncryptionProfile.Id,
  );
  expect(second.ETag).toBe(first.ETag);
});
