import { expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { name } from "../helpers.ts";
import {
  cloudfront,
  failure,
  invalidArgument,
  keyGroups,
  publicKeys,
  withoutMetadata,
} from "./helpers.ts";

const key = publicKeys();
const group = keyGroups();

test("UpdateKeyGroup replaces Name, Items and Comment and answers the group with a later LastModifiedTime and the same Id, and the reads return the change", async () => {
  const a = (await key()).PublicKey!.Id;
  const b = (await key()).PublicKey!.Id;
  const created = await group({ Items: [a], Comment: "first" });
  const Id = created.KeyGroup!.Id;
  const config = { Name: name("renamed"), Items: [b], Comment: "second" };
  const updated = withoutMetadata(
    await cloudfront.updateKeyGroup({
      Id,
      IfMatch: created.ETag,
      KeyGroupConfig: config,
    }),
  );
  expect(updated).toEqual({
    KeyGroup: {
      Id,
      LastModifiedTime: expect.any(Date),
      KeyGroupConfig: config,
    },
    ETag: expect.any(String),
  });
  expect(updated.KeyGroup!.LastModifiedTime.getTime()).toBeGreaterThan(
    created.KeyGroup!.LastModifiedTime.getTime(),
  );
  expect(withoutMetadata(await cloudfront.getKeyGroup({ Id }))).toEqual(
    updated,
  );
  expect((await cloudfront.getKeyGroupConfig({ Id })).KeyGroupConfig).toEqual(
    config,
  );
  await group.destroy(Id);
  await key.destroy(a);
  await key.destroy(b);
});

test("UpdateKeyGroup without Comment, or with an empty Comment, removes it, though the answer to an empty Comment has it", async () => {
  const pk = (await key()).PublicKey!.Id;
  const created = await group({ Items: [pk], Comment: "first" });
  const { Id, KeyGroupConfig } = created.KeyGroup!;
  const { Comment, ...rest } = KeyGroupConfig;
  const omitted = await cloudfront.updateKeyGroup({
    Id,
    IfMatch: created.ETag,
    KeyGroupConfig: rest,
  });
  expect(omitted.KeyGroup!.KeyGroupConfig).not.toHaveProperty("Comment");
  expect(
    (await cloudfront.getKeyGroup({ Id })).KeyGroup!.KeyGroupConfig,
  ).not.toHaveProperty("Comment");

  const set = await cloudfront.updateKeyGroup({
    Id,
    IfMatch: omitted.ETag,
    KeyGroupConfig: { ...rest, Comment: "again" },
  });
  expect(set.KeyGroup!.KeyGroupConfig.Comment).toBe("again");
  const empty = await cloudfront.updateKeyGroup({
    Id,
    IfMatch: set.ETag,
    KeyGroupConfig: { ...rest, Comment: "" },
  });
  // The answer echoes the empty Comment, and the reads leave it out.
  expect(empty.KeyGroup!.KeyGroupConfig.Comment).toBe("");
  expect(
    (await cloudfront.getKeyGroup({ Id })).KeyGroup!.KeyGroupConfig,
  ).not.toHaveProperty("Comment");
  expect(
    (await cloudfront.getKeyGroupConfig({ Id })).KeyGroupConfig,
  ).not.toHaveProperty("Comment");
  await group.destroy(Id);
  await key.destroy(pk);
});

test("a Comment of 128 characters is accepted, and 129 is refused with InvalidArgument by CreateKeyGroup and UpdateKeyGroup", async () => {
  const pk = (await key()).PublicKey!.Id;
  const tooLong = {
    ...invalidArgument,
    message: "The parameter Comment is too big.",
  };
  expectError(
    await failure(
      cloudfront.createKeyGroup({
        KeyGroupConfig: {
          Name: name("kg"),
          Items: [pk],
          Comment: "x".repeat(129),
        },
      }),
    ),
    AwsInvalidInputError,
    tooLong,
  );
  const created = await group({ Items: [pk], Comment: "x".repeat(128) });
  const { Id, KeyGroupConfig } = created.KeyGroup!;
  expect(KeyGroupConfig.Comment).toBe("x".repeat(128));
  expectError(
    await failure(
      cloudfront.updateKeyGroup({
        Id,
        IfMatch: created.ETag,
        KeyGroupConfig: { ...KeyGroupConfig, Comment: "y".repeat(129) },
      }),
    ),
    AwsInvalidInputError,
    tooLong,
  );
  expect(
    (await cloudfront.getKeyGroup({ Id })).KeyGroup!.KeyGroupConfig.Comment,
  ).toBe("x".repeat(128));
  await group.destroy(Id);
  await key.destroy(pk);
});
