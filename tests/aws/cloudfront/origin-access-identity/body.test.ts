import { expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { cloudfront, failure, oais, reads } from "./helpers.ts";

const oai = oais();

test("CreateCloudFrontOriginAccessIdentity and UpdateCloudFrontOriginAccessIdentity refuse an omitted config", async () => {
  const created = await oai({ Comment: "kept" });
  const Id = created.CloudFrontOriginAccessIdentity!.Id;
  const before = await reads(Id);
  const errors = [
    await failure(async () => {
      const answer = await cloudfront.createCloudFrontOriginAccessIdentity(
        {} as never,
      );
      oai.track(answer.CloudFrontOriginAccessIdentity!.Id);
    }),
    await failure(() =>
      cloudfront.updateCloudFrontOriginAccessIdentity({
        Id,
        IfMatch: created.ETag,
      } as never),
    ),
  ];
  for (const error of errors) {
    expectError(error, AwsInvalidInputError, {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
    });
  }
  expect(await reads(Id)).toEqual(before);
});
