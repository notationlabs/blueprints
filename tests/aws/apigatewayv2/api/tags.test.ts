import { beforeAll, expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/apigatewayv2/index.ts";
import { expectError } from "../../../helpers.ts";
import { apiArn, apigw, failure } from "../helpers.ts";
import { apiFactory } from "./helpers.ts";

const { createApi, refusedCreate } = apiFactory();

const invalid = (message: string) => ({
  kind: "invalid input",
  code: "BadRequestException",
  status: 400,
  message,
});

let ApiId: string;
let ResourceArn: string;

beforeAll(async () => {
  ApiId = (await createApi("tags", { Tags: { keep: "1", change: "1" } }))
    .ApiId!;
  ResourceArn = apiArn(ApiId);
});

test("TagResource adds keys and replaces values and keeps the keys it isn't given, a key differing only in case is another key, an empty value is stored, and GetTags and GetApi read the tags at once", async () => {
  await apigw.tagResource({
    ResourceArn,
    Tags: { change: "2", Change: "3", empty: "" },
  });
  const expected = { keep: "1", change: "2", Change: "3", empty: "" };
  expect((await apigw.getTags({ ResourceArn })).Tags).toEqual(expected);
  expect((await apigw.getApi({ ApiId })).Tags).toEqual(expected);
});

test("UntagResource removes the keys it is given at once, ignores a key that isn't there, and takes an empty list of keys", async () => {
  await apigw.tagResource({ ResourceArn, Tags: { gone: "1" } });
  await apigw.untagResource({ ResourceArn, TagKeys: ["gone", "missing"] });
  await apigw.untagResource({ ResourceArn, TagKeys: [] });
  const { Tags } = await apigw.getTags({ ResourceArn });
  expect(Tags).not.toHaveProperty("gone");
  expect(Tags).toHaveProperty("keep", "1");
});

test("a key that starts with aws:, in any case, is BadRequestException, with one message on CreateApi and another on TagResource", async () => {
  expectError(
    await refusedCreate({
      Name: "bp-aws-tag",
      ProtocolType: "HTTP",
      Tags: { "AWS:x": "1" },
    }),
    AwsInvalidInputError,
    invalid(
      "Invalid tag key. Tag keys cannot start with 'aws:' (case insensitive)",
    ),
  );
  expectError(
    await failure(apigw.tagResource({ ResourceArn, Tags: { "aws:x": "1" } })),
    AwsInvalidInputError,
    invalid(
      "Invalid tag key. Customers cannot set tag keys starting with aws: (case insensitive)",
    ),
  );
});

test("a key of 128 characters and a value of 256 are accepted; a key of 129 or a value of 257 is BadRequestException, though the API model gives values up to 1600", async () => {
  await apigw.tagResource({
    ResourceArn,
    Tags: { ["k".repeat(128)]: "v".repeat(256) },
  });
  expectError(
    await failure(
      apigw.tagResource({ ResourceArn, Tags: { ["k".repeat(129)]: "v" } }),
    ),
    AwsInvalidInputError,
    invalid(
      "1 validation error detected: Value '{tags}' at 'addedTags' failed to satisfy constraint: Map keys must satisfy constraint: [Member must have length less than or equal to 128, Member must have length greater than or equal to 1]",
    ),
  );
  expectError(
    await failure(
      apigw.tagResource({ ResourceArn, Tags: { long: "v".repeat(257) } }),
    ),
    AwsInvalidInputError,
    invalid(
      "1 validation error detected: Value '{tags}' at 'addedTags' failed to satisfy constraint: Map value must satisfy constraint: [Member must have length less than or equal to 256{rest}",
    ),
  );
  await apigw.untagResource({ ResourceArn, TagKeys: ["k".repeat(128)] });
});

test("TagResource that would give the API more than 50 tags is BadRequestException 'The resultant tag set must not have more than 50 user tags.' and adds none", async () => {
  const before = (await apigw.getTags({ ResourceArn })).Tags!;
  const Tags: Record<string, string> = {};
  for (let i = 0; i <= 50 - Object.keys(before).length; i++)
    Tags[`t${i}`] = "v";
  expectError(
    await failure(apigw.tagResource({ ResourceArn, Tags })),
    AwsInvalidInputError,
    invalid("The resultant tag set must not have more than 50 user tags."),
  );
  expect((await apigw.getTags({ ResourceArn })).Tags).toEqual(before);
});
