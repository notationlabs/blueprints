import { expect, test } from "vitest";
import { config, oais, reads, retrying, withoutMetadata } from "./helpers.ts";
import { cloudfront } from "./helpers.ts";

const oai = oais();

test("UpdateCloudFrontOriginAccessIdentity changes the Comment, answers a new ETag with the same Id and S3CanonicalUserId, and the next reads return the change", async () => {
  const sent = config({ Comment: "first" });
  const created = await oai(sent);
  const { Id, S3CanonicalUserId } = created.CloudFrontOriginAccessIdentity!;
  const changed = { ...sent, Comment: "second" };
  const answer = withoutMetadata(
    await retrying(() =>
      cloudfront.updateCloudFrontOriginAccessIdentity({
        Id,
        IfMatch: created.ETag,
        CloudFrontOriginAccessIdentityConfig: changed,
      }),
    ),
  );
  expect(answer).toEqual({
    CloudFrontOriginAccessIdentity: {
      Id,
      S3CanonicalUserId,
      CloudFrontOriginAccessIdentityConfig: changed,
    },
    ETag: expect.any(String),
  });
  expect(answer.ETag).not.toBe(created.ETag);
  expect(await reads(Id)).toEqual({
    get: answer.CloudFrontOriginAccessIdentity,
    config: changed,
    list: { Id, S3CanonicalUserId, Comment: "second" },
    ETag: answer.ETag,
  });
});
