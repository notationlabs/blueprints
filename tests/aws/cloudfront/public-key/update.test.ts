import { expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  cloudfront,
  failure,
  invalidArgument,
  keyConfig,
  publicKeys,
  rsaKey,
  withoutMetadata,
} from "./helpers.ts";

const key = publicKeys();

test("UpdatePublicKey changes Comment and answers the key, and the reads return the change with the same Id, CreatedTime, CallerReference, Name and EncodedKey", async () => {
  const created = await key({ Comment: "first" });
  const { Id, CreatedTime, PublicKeyConfig } = created.PublicKey!;
  const updated = withoutMetadata(
    await cloudfront.updatePublicKey({
      Id,
      IfMatch: created.ETag,
      PublicKeyConfig: { ...PublicKeyConfig, Comment: "second" },
    }),
  );
  const expected = {
    Id,
    CreatedTime,
    PublicKeyConfig: { ...PublicKeyConfig, Comment: "second" },
  };
  expect(updated).toEqual({ PublicKey: expected, ETag: expect.any(String) });
  expect(withoutMetadata(await cloudfront.getPublicKey({ Id }))).toEqual({
    PublicKey: expected,
    ETag: updated.ETag,
  });
  expect((await cloudfront.getPublicKeyConfig({ Id })).PublicKeyConfig).toEqual(
    expected.PublicKeyConfig,
  );
  await key.destroy(Id);
});

test("UpdatePublicKey without Comment, or with an empty Comment, sets Comment to an empty string", async () => {
  const created = await key({ Comment: "first" });
  const { Id, PublicKeyConfig } = created.PublicKey!;
  const { Comment, ...rest } = PublicKeyConfig;
  const omitted = await cloudfront.updatePublicKey({
    Id,
    IfMatch: created.ETag,
    PublicKeyConfig: rest,
  });
  expect(omitted.PublicKey!.PublicKeyConfig.Comment).toBe("");
  expect(
    (await cloudfront.getPublicKey({ Id })).PublicKey!.PublicKeyConfig.Comment,
  ).toBe("");

  const set = await cloudfront.updatePublicKey({
    Id,
    IfMatch: omitted.ETag,
    PublicKeyConfig: { ...rest, Comment: "again" },
  });
  expect(set.PublicKey!.PublicKeyConfig.Comment).toBe("again");
  const empty = await cloudfront.updatePublicKey({
    Id,
    IfMatch: set.ETag,
    PublicKeyConfig: { ...rest, Comment: "" },
  });
  expect(empty.PublicKey!.PublicKeyConfig.Comment).toBe("");
  expect(
    (await cloudfront.getPublicKeyConfig({ Id })).PublicKeyConfig!.Comment,
  ).toBe("");
  await key.destroy(Id);
});

test("UpdatePublicKey refuses a new Name or EncodedKey with CannotChangeImmutablePublicKeyFields and a new CallerReference with IllegalUpdate, and the key is unchanged", async () => {
  const created = await key({ Comment: "kept" });
  const { Id, PublicKeyConfig } = created.PublicKey!;
  const immutable = {
    kind: "invalid input",
    code: "CannotChangeImmutablePublicKeyFields",
    status: 400,
    message:
      "You cannot modify encoded material and name of a public key once created.",
  };
  for (const change of [
    { Name: `${PublicKeyConfig.Name}-new` },
    { EncodedKey: rsaKey() },
  ]) {
    expectError(
      await failure(
        cloudfront.updatePublicKey({
          Id,
          IfMatch: created.ETag,
          PublicKeyConfig: {
            ...PublicKeyConfig,
            Comment: "changed",
            ...change,
          },
        }),
      ),
      AwsInvalidInputError,
      immutable,
    );
  }
  expectError(
    await failure(
      cloudfront.updatePublicKey({
        Id,
        IfMatch: created.ETag,
        PublicKeyConfig: {
          ...PublicKeyConfig,
          Comment: "changed",
          CallerReference: `${PublicKeyConfig.CallerReference}-new`,
        },
      }),
    ),
    AwsInvalidInputError,
    {
      kind: "invalid input",
      code: "IllegalUpdate",
      status: 400,
      message: "You cannot update Name or CallerReference.",
    },
  );
  expect(withoutMetadata(await cloudfront.getPublicKey({ Id }))).toEqual({
    PublicKey: created.PublicKey,
    ETag: created.ETag,
  });
  await key.destroy(Id);
});

test("a Comment of 128 characters is accepted, and 129 is refused with InvalidArgument by CreatePublicKey and UpdatePublicKey", async () => {
  const tooLong = {
    ...invalidArgument,
    message: "The parameter Comment is too big.",
  };
  expectError(
    await failure(
      cloudfront.createPublicKey({
        PublicKeyConfig: keyConfig({ Comment: "x".repeat(129) }),
      }),
    ),
    AwsInvalidInputError,
    tooLong,
  );
  const created = await key({ Comment: "x".repeat(128) });
  const { Id, PublicKeyConfig } = created.PublicKey!;
  expect(PublicKeyConfig.Comment).toBe("x".repeat(128));
  expectError(
    await failure(
      cloudfront.updatePublicKey({
        Id,
        IfMatch: created.ETag,
        PublicKeyConfig: { ...PublicKeyConfig, Comment: "y".repeat(129) },
      }),
    ),
    AwsInvalidInputError,
    tooLong,
  );
  expect(
    (await cloudfront.getPublicKey({ Id })).PublicKey!.PublicKeyConfig.Comment,
  ).toBe("x".repeat(128));
  await key.destroy(Id);
});
