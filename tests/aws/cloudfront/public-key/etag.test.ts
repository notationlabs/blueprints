import { expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsPreconditionError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { cloudfront, failure, publicKeys, withoutMetadata } from "./helpers.ts";

const key = publicKeys();

const invalidIfMatch = {
  kind: "invalid input",
  code: "InvalidIfMatchVersion",
  status: 400,
  message: "The If-Match version is missing or not valid for the resource.",
};
const preconditionFailed = {
  kind: "refused",
  code: "PreconditionFailed",
  status: 412,
  message:
    "The request failed because it didn't meet the preconditions in one or more request-header fields.",
};

test("UpdatePublicKey and DeletePublicKey without IfMatch, or with a value that isn't an ETag, are refused with InvalidIfMatchVersion, and with an earlier ETag with PreconditionFailed, and the key is unchanged", async () => {
  const created = await key({ Comment: "first" });
  const { Id, PublicKeyConfig } = created.PublicKey!;
  const updated = await cloudfront.updatePublicKey({
    Id,
    IfMatch: created.ETag,
    PublicKeyConfig: { ...PublicKeyConfig, Comment: "second" },
  });
  const before = withoutMetadata(await cloudfront.getPublicKey({ Id }));
  const config = { ...PublicKeyConfig, Comment: "third" };

  // The client's types require IfMatch, so a request without it is cast.
  for (const IfMatch of [undefined, "not-an-etag"] as never[]) {
    expectError(
      await failure(
        cloudfront.updatePublicKey({ Id, IfMatch, PublicKeyConfig: config }),
      ),
      AwsInvalidInputError,
      invalidIfMatch,
    );
    expectError(
      await failure(cloudfront.deletePublicKey({ Id, IfMatch })),
      AwsInvalidInputError,
      invalidIfMatch,
    );
  }
  expectError(
    await failure(
      cloudfront.updatePublicKey({
        Id,
        IfMatch: created.ETag,
        PublicKeyConfig: config,
      }),
    ),
    AwsPreconditionError,
    preconditionFailed,
  );
  expectError(
    await failure(cloudfront.deletePublicKey({ Id, IfMatch: created.ETag })),
    AwsPreconditionError,
    preconditionFailed,
  );
  expect(withoutMetadata(await cloudfront.getPublicKey({ Id }))).toEqual(
    before,
  );
  await cloudfront.deletePublicKey({ Id, IfMatch: updated.ETag });
});

test("two new keys share an initial ETag, and even an unchanged configuration gives a new ETag on UpdatePublicKey that the reads return", async () => {
  const a = await key();
  const b = await key();
  expect(a.PublicKey!.Id).not.toBe(b.PublicKey!.Id);
  expect(a.ETag).toBe(b.ETag);
  const { Id, PublicKeyConfig } = a.PublicKey!;
  const seen = new Set([a.ETag]);
  let ETag = a.ETag;
  for (const Comment of ["", "", "changed"]) {
    const answer = await cloudfront.updatePublicKey({
      Id,
      IfMatch: ETag,
      PublicKeyConfig: { ...PublicKeyConfig, Comment },
    });
    expect(seen.has(answer.ETag)).toBe(false);
    seen.add(answer.ETag);
    ETag = answer.ETag;
    expect((await cloudfront.getPublicKey({ Id })).ETag).toBe(ETag);
    expect((await cloudfront.getPublicKeyConfig({ Id })).ETag).toBe(ETag);
  }
  await key.destroy(Id);
  await key.destroy(b.PublicKey!.Id);
});
