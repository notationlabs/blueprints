import { beforeAll, expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/apigatewayv2/index.ts";
import { expectError } from "../../../helpers.ts";
import { apiArn, apigw, apis, failure, stageArn } from "../helpers.ts";
import { badRequest } from "./helpers.ts";

const create = apis();
let ApiId: string;

beforeAll(async () => {
  ApiId = (await create("stage-tags")).ApiId!;
});

test("Tags on CreateStage are in its answer, in GetStage and in GetTags of the stage's ARN", async () => {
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
  expect((await apigw.getStage({ ApiId, StageName: "tagged" })).Tags).toEqual({
    a: "1",
    b: "2",
  });
});

test("TagResource of the stage's ARN adds keys, replaces values and keeps the keys it isn't given, UntagResource removes the keys it is given, and GetStage and GetTags read each change at once, five times over; the API's own tags don't change", async () => {
  await apigw.createStage({
    ApiId,
    StageName: "retag",
    Tags: { keep: "1", change: "1" },
  });
  const ResourceArn = stageArn(ApiId, "retag");
  const read = async () => ({
    stage: (await apigw.getStage({ ApiId, StageName: "retag" })).Tags,
    tags: (await apigw.getTags({ ResourceArn })).Tags,
  });
  for (let i = 0; i < 5; i++) {
    await apigw.tagResource({
      ResourceArn,
      Tags: { change: `${i}`, [`added${i}`]: "x" },
    });
    const tagged = { keep: "1", change: `${i}`, [`added${i}`]: "x" };
    expect(await read()).toEqual({ stage: tagged, tags: tagged });
    await apigw.untagResource({ ResourceArn, TagKeys: [`added${i}`] });
    const untagged = { keep: "1", change: `${i}` };
    expect(await read()).toEqual({ stage: untagged, tags: untagged });
  }
  expect((await apigw.getTags({ ResourceArn: apiArn(ApiId) })).Tags).toEqual(
    {},
  );
});

test("TagResource of the stage's ARN refuses a key that starts with aws:, in any case, a key of 129 characters, a value of 257 and more than 50 tags with BadRequestException 400, and adds none", async () => {
  await apigw.createStage({ ApiId, StageName: "refused", Tags: { a: "1" } });
  const ResourceArn = stageArn(ApiId, "refused");
  const refused = async (Tags: Record<string, string>) =>
    failure(apigw.tagResource({ ResourceArn, Tags }));
  for (const key of ["aws:x", "AWS:x", "Aws:x"]) {
    expectError(
      await refused({ [key]: "1" }),
      AwsInvalidInputError,
      badRequest(
        "Invalid tag key. Customers cannot set tag keys starting with aws: (case insensitive)",
      ),
    );
  }
  expectError(
    await refused({ ["k".repeat(129)]: "v" }),
    AwsInvalidInputError,
    badRequest(
      "1 validation error detected: Value '{tags}' at 'addedTags' failed to satisfy constraint: Map keys must satisfy constraint: [Member must have length less than or equal to 128, Member must have length greater than or equal to 1]",
    ),
  );
  expectError(
    await refused({ long: "v".repeat(257) }),
    AwsInvalidInputError,
    badRequest(
      "1 validation error detected: Value '{tags}' at 'addedTags' failed to satisfy constraint: Map value must satisfy constraint: [Member must have length less than or equal to 256{rest}",
    ),
  );
  const fifty: Record<string, string> = {};
  for (let i = 0; i < 50; i++) fifty[`t${i}`] = "x";
  expectError(
    await refused(fifty),
    AwsInvalidInputError,
    badRequest("The resultant tag set must not have more than 50 user tags."),
  );
  expect((await apigw.getTags({ ResourceArn })).Tags).toEqual({ a: "1" });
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
