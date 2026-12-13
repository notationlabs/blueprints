import { expect, test } from "vitest";
import { cloudfront, connectionGroups, retrying } from "./helpers.ts";

const group = connectionGroups();

test("CreateConnectionGroup with Tags answers them, GetConnectionGroup, GetConnectionGroupByRoutingEndpoint, UpdateConnectionGroup and ListConnectionGroups leave them out, and ListTagsForResource of the group's Arn reads them, with an empty Value for a tag sent without one", async () => {
  const Tags = { Items: [{ Key: "bp", Value: "one" }, { Key: "empty" }] };
  const created = await group("tags", { Enabled: false, Tags });
  const { Id, Arn, RoutingEndpoint } = created.ConnectionGroup!;
  // A tag sent without a Value is answered without one.
  expect(created.ConnectionGroup!.Tags).toEqual(Tags);
  const got = await retrying(() =>
    cloudfront.getConnectionGroup({ Identifier: Id }),
  );
  expect(got.ConnectionGroup).not.toHaveProperty("Tags");
  const byEndpoint = await retrying(() =>
    cloudfront.getConnectionGroupByRoutingEndpoint({ RoutingEndpoint }),
  );
  expect(byEndpoint.ConnectionGroup).not.toHaveProperty("Tags");
  const updated = await retrying(() =>
    cloudfront.updateConnectionGroup({ Id, IfMatch: got.ETag }),
  );
  expect(updated.ConnectionGroup).not.toHaveProperty("Tags");
  const page = await retrying(() => cloudfront.listConnectionGroups({}));
  for (const item of page.ConnectionGroups ?? []) {
    expect(item).not.toHaveProperty("Tags");
  }
  const listed = await retrying(() =>
    cloudfront.listTagsForResource({ Resource: Arn }),
  );
  // ListTagsForResource answers an empty Value for a tag sent without one.
  expect(listed.Tags).toEqual({
    Items: [
      { Key: "bp", Value: "one" },
      { Key: "empty", Value: "" },
    ],
  });
});

test("TagResource and UntagResource change the tags of a connection group, which ListTagsForResource reads", async () => {
  const created = await group("tag-calls", { Enabled: false });
  const Resource = created.ConnectionGroup!.Arn;
  await retrying(() =>
    cloudfront.tagResource({
      Resource,
      Tags: {
        Items: [
          { Key: "a", Value: "1" },
          { Key: "b", Value: "2" },
        ],
      },
    }),
  );
  await retrying(() =>
    cloudfront.untagResource({ Resource, TagKeys: { Items: ["a"] } }),
  );
  const listed = await retrying(() =>
    cloudfront.listTagsForResource({ Resource }),
  );
  expect(listed.Tags).toEqual({ Items: [{ Key: "b", Value: "2" }] });
});
