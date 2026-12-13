import { expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  config,
  entries,
  failure,
  oais,
  reads,
  refusedCreate,
  retrying,
  update,
} from "./helpers.ts";

const oai = oais();

test("a Comment of 128 characters is accepted, and 129 are refused by CreateCloudFrontOriginAccessIdentity and UpdateCloudFrontOriginAccessIdentity with InvalidArgument 'The parameter Comment is too big.'", async () => {
  const Comment = "c".repeat(128);
  const sent = config({ Comment });
  const Id = (await oai(sent)).CloudFrontOriginAccessIdentity!.Id;
  expect((await reads(Id)).config).toEqual(sent);
  for (const error of [
    await refusedCreate(config({ Comment: Comment + "c" })),
    await failure(() => update(Id, { ...sent, Comment: Comment + "c" })),
  ]) {
    expectError(error, AwsInvalidInputError, {
      ...entries.invalidArgument,
      message: "The parameter Comment is too big.",
    });
  }
  expect((await reads(Id)).config).toEqual(sent);
});

test("an empty Comment is stored as none: the reads leave Comment out, and so does the answer of the create that sent it, while the answer of the update that sent it echoes it", async () => {
  const sent = config({ Comment: "" });
  const created = await oai(sent);
  const Id = created.CloudFrontOriginAccessIdentity!.Id;
  const S3CanonicalUserId =
    created.CloudFrontOriginAccessIdentity!.S3CanonicalUserId;
  const without = { CallerReference: sent.CallerReference };
  expect(
    created.CloudFrontOriginAccessIdentity!
      .CloudFrontOriginAccessIdentityConfig,
  ).toEqual(without);
  const expected = {
    get: {
      Id,
      S3CanonicalUserId,
      CloudFrontOriginAccessIdentityConfig: without,
    },
    config: without,
    list: { Id, S3CanonicalUserId },
  };
  expect(await reads(Id)).toMatchObject(expected);
  expect((await reads(Id)).list).not.toHaveProperty("Comment");
  // An update from a comment to an empty one removes the comment.
  await retrying(() => update(Id, { ...sent, Comment: "x" }));
  expect((await reads(Id)).config).toEqual({ ...sent, Comment: "x" });
  const answer = await retrying(() => update(Id, sent));
  expect(
    answer.CloudFrontOriginAccessIdentity!.CloudFrontOriginAccessIdentityConfig,
  ).toEqual(sent);
  const after = await reads(Id);
  expect(after).toMatchObject(expected);
  expect(after.config).toEqual(without);
  expect(after.list).not.toHaveProperty("Comment");
});
