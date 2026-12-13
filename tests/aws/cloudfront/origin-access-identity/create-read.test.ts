import { expect, test } from "vitest";
import { AwsNotFoundError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  cloudfront,
  config,
  entries,
  failure,
  listed,
  oais,
  reads,
  retrying,
  withoutMetadata,
} from "./helpers.ts";

const oai = oais();

test("CreateCloudFrontOriginAccessIdentity answers the Id, S3CanonicalUserId, ETag and Location and the config that it was sent, and GetCloudFrontOriginAccessIdentity, GetCloudFrontOriginAccessIdentityConfig and ListCloudFrontOriginAccessIdentities return it at once; the list's item has no CallerReference", async () => {
  const sent = config({ Comment: "first" });
  const created = withoutMetadata(await oai(sent));
  const Id = created.CloudFrontOriginAccessIdentity!.Id;
  const S3CanonicalUserId =
    created.CloudFrontOriginAccessIdentity!.S3CanonicalUserId;
  expect(S3CanonicalUserId).toMatch(/^[0-9a-f]{96}$/);
  expect(created).toEqual({
    CloudFrontOriginAccessIdentity: {
      Id,
      S3CanonicalUserId,
      CloudFrontOriginAccessIdentityConfig: sent,
    },
    ETag: expect.any(String),
    Location: `https://cloudfront.amazonaws.com/2020-05-31/origin-access-identity/cloudfront/${Id}`,
  });
  expect(await reads(Id)).toEqual({
    get: created.CloudFrontOriginAccessIdentity,
    config: sent,
    list: { Id, S3CanonicalUserId, Comment: "first" },
    ETag: created.ETag,
  });
});

test("in 3 rounds, the reads return an origin access identity at once after CreateCloudFrontOriginAccessIdentity and don't at once after DeleteCloudFrontOriginAccessIdentity", async () => {
  for (let round = 0; round < 3; round++) {
    const created = await oai();
    const Id = created.CloudFrontOriginAccessIdentity!.Id;
    const read = await retrying(() =>
      cloudfront.getCloudFrontOriginAccessIdentity({ Id }),
    );
    expect(read.CloudFrontOriginAccessIdentity!.Id).toBe(Id);
    expect((await listed(Id))?.Id).toBe(Id);
    await retrying(() =>
      cloudfront.deleteCloudFrontOriginAccessIdentity({
        Id,
        IfMatch: read.ETag,
      }),
    );
    for (const call of [
      () => cloudfront.getCloudFrontOriginAccessIdentity({ Id }),
      () => cloudfront.getCloudFrontOriginAccessIdentityConfig({ Id }),
    ]) {
      expectError(await failure(call), AwsNotFoundError, entries.notFound);
    }
    expect(await listed(Id)).toBeUndefined();
  }
});
