import { beforeAll, expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/apigatewayv2/index.ts";
import { expectError } from "../../../helpers.ts";
import { apigw, apis, failure, stageArn } from "../helpers.ts";
import { badRequest } from "./helpers.ts";

const create = apis();
let ApiId: string;

beforeAll(async () => {
  ApiId = (await create("stage-tags")).ApiId!;
});

test("Tags on CreateStage are in its answer, in GetStage and in GetTags of the stage's ARN; TagResource and UntagResource of the stage's ARN change them, and GetStage reads the change at once", async () => {
  const answer = await apigw.createStage({
    ApiId,
    StageName: "tagged",
    Tags: { a: "1", b: "2" },
  });
  expect(answer.Tags).toEqual({ a: "1", b: "2" });
  const ResourceArn = stageArn(ApiId, "tagged");
  expect((await apigw.getTags({ ResourceArn })).Tags).toEqual({
    a: "1",
    b: "2",
  });
  await apigw.tagResource({ ResourceArn, Tags: { b: "two", c: "3" } });
  await apigw.untagResource({ ResourceArn, TagKeys: ["a"] });
  const read = await apigw.getStage({ ApiId, StageName: "tagged" });
  expect(read.Tags).toEqual({ b: "two", c: "3" });
});

test("50 tags are accepted; 51 on CreateStage are BadRequestException 400 'The resultant tag set must not have more than 50 user tags.', and so is a key that starts with 'aws:' 'Invalid tag key. ...'", async () => {
  const fifty: Record<string, string> = {};
  for (let i = 0; i < 50; i++) fifty[`t${i}`] = "x";
  const answer = await apigw.createStage({
    ApiId,
    StageName: "fifty",
    Tags: fifty,
  });
  expect(Object.keys(answer.Tags!)).toHaveLength(50);
  expectError(
    await failure(
      apigw.createStage({
        ApiId,
        StageName: "fiftyone",
        Tags: { ...fifty, t50: "x" },
      }),
    ),
    AwsInvalidInputError,
    badRequest("The resultant tag set must not have more than 50 user tags."),
  );
  expectError(
    await failure(
      apigw.createStage({
        ApiId,
        StageName: "awstag",
        Tags: { "AWS:x": "y" },
      }),
    ),
    AwsInvalidInputError,
    badRequest(
      "Invalid tag key. Customers cannot set tag keys starting with aws: (case insensitive)",
    ),
  );
});
