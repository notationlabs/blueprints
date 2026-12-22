import { expect, test } from "vitest";
import { AwsPermissionError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  accessDenied,
  allow,
  failure,
  permitted,
  resources,
  withSuffix,
} from "../kv-helpers.ts";

const { store, role } = resources();

test("The tag calls need their own action on the store's ARN with the Id, and TagResource can be limited by tag key", async () => {
  const { ARN: Resource, Name } = await store();
  const [wrong, limited] = await Promise.all([
    role(allow("cloudfront:*", withSuffix(Resource, Name))),
    role(
      allow("cloudfront:ListTagsForResource", Resource),
      allow(["cloudfront:TagResource", "cloudfront:UntagResource"], Resource, {
        "ForAllValues:StringEquals": { "aws:TagKeys": ["ok"] },
      }),
    ),
  ]);
  const denied = async (call: Promise<unknown>, action: string) => {
    const error = await failure(call);
    expectError(error, AwsPermissionError, accessDenied);
    expect(error.message).toContain(
      `perform: cloudfront:${action} on resource: ${Resource} because`,
    );
  };
  const tag = (Key: string) => ({
    Resource,
    Tags: { Items: [{ Key, Value: "1" }] },
  });
  const key = (Key: string) => ({ Resource, TagKeys: { Items: [Key] } });
  await denied(
    wrong.client.listTagsForResource({ Resource }),
    "ListTagsForResource",
  );
  await denied(wrong.client.tagResource(tag("ok")), "TagResource");
  await denied(wrong.client.untagResource(key("ok")), "UntagResource");
  const read = () => limited.client.listTagsForResource({ Resource });
  await permitted(read);
  await limited.client.tagResource(tag("ok"));
  await denied(limited.client.tagResource(tag("other")), "TagResource");
  await denied(limited.client.untagResource(key("other")), "UntagResource");
  expect((await read()).Tags.Items).toEqual([{ Key: "ok", Value: "1" }]);
  await limited.client.untagResource(key("ok"));
  expect((await read()).Tags.Items).toEqual([]);
});
