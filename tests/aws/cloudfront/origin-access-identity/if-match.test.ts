import { expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsPreconditionError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  cloudfront,
  config,
  entries,
  failure,
  oais,
  reads,
  retrying,
} from "./helpers.ts";

const oai = oais();

test("UpdateCloudFrontOriginAccessIdentity and DeleteCloudFrontOriginAccessIdentity refuse a request without IfMatch, or with an IfMatch that no version has, with InvalidIfMatchVersion, and an earlier ETag with PreconditionFailed, and the identity is unchanged", async () => {
  const sent = config({ Comment: "first" });
  const created = await oai(sent);
  const Id = created.CloudFrontOriginAccessIdentity!.Id;
  const updated = await retrying(() =>
    cloudfront.updateCloudFrontOriginAccessIdentity({
      Id,
      IfMatch: created.ETag,
      CloudFrontOriginAccessIdentityConfig: { ...sent, Comment: "second" },
    }),
  );
  const before = await reads(Id);
  const change = { ...sent, Comment: "third" };
  // The client's types require IfMatch, so the missing one is sent by a cast.
  for (const IfMatch of [undefined as never as string, "EXXXXXXXXXXXX"]) {
    for (const error of [
      await failure(() =>
        cloudfront.updateCloudFrontOriginAccessIdentity({
          Id,
          IfMatch,
          CloudFrontOriginAccessIdentityConfig: change,
        }),
      ),
      await failure(() =>
        cloudfront.deleteCloudFrontOriginAccessIdentity({ Id, IfMatch }),
      ),
    ]) {
      expectError(error, AwsInvalidInputError, entries.ifMatch);
    }
  }
  for (const error of [
    await failure(() =>
      cloudfront.updateCloudFrontOriginAccessIdentity({
        Id,
        IfMatch: created.ETag,
        CloudFrontOriginAccessIdentityConfig: change,
      }),
    ),
    await failure(() =>
      cloudfront.deleteCloudFrontOriginAccessIdentity({
        Id,
        IfMatch: created.ETag,
      }),
    ),
  ]) {
    expectError(error, AwsPreconditionError, entries.precondition);
  }
  expect(await reads(Id)).toEqual(before);
  expect(before.ETag).toBe(updated.ETag);
});

test("two new origin access identities have the same ETag, and an update gives a new one", async () => {
  const first = await oai();
  const second = await oai();
  expect(second.ETag).toBe(first.ETag);
  const { Id, CloudFrontOriginAccessIdentityConfig } =
    first.CloudFrontOriginAccessIdentity!;
  const updated = await retrying(() =>
    cloudfront.updateCloudFrontOriginAccessIdentity({
      Id,
      IfMatch: first.ETag,
      CloudFrontOriginAccessIdentityConfig: {
        CallerReference: CloudFrontOriginAccessIdentityConfig!.CallerReference,
        Comment: "changed",
      },
    }),
  );
  expect(updated.ETag).not.toBe(first.ETag);
});
