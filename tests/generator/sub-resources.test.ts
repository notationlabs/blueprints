import { expect, test } from "vitest";
import type { Blueprint, SubResource } from "../../schema/index.d.ts";
import { subResourcesResolve } from "../../cli/lib/checks/references.ts";
import { schemaErrors } from "../../cli/lib/checks/schema.ts";
import { toSubject } from "../../cli/lib/checks/subject.ts";
import { readJson } from "../../cli/utils/json.ts";
import { blueprint, field, file } from "./fixtures.ts";

const tag = blueprint("aws/cloudfront/tag", {
  identity: { fields: ["Resource", "Key"], notes: [] },
  fields: [field("Resource"), field("Key"), field("Value")],
});

function check(parent: Blueprint, ...children: Blueprint[]) {
  const subject = toSubject(file(parent));
  return subResourcesResolve(subject, [
    subject,
    ...children.map((child) => toSubject(file(child))),
  ]);
}

function link(arn: string): SubResource {
  return {
    blueprintId: tag.id,
    mappings: [
      { parent: arn, child: "Resource" },
      { parent: "Tags.Items[].Key", child: "Key" },
      { parent: "Tags.Items[].Value", child: "Value" },
    ],
  };
}

function withTags(
  subResource: unknown,
  resource = "key-value-store",
): Blueprint {
  const parent: Blueprint = readJson(
    `blueprints/aws/cloudfront/${resource}.json`,
  );
  const tags = parent.fields.find((f) => f.name === "Tags")!;
  const items = tags.fields!.find((f) => f.name === "Items")!;
  Object.assign(items, { subResource });
  return parent;
}

test("CloudFront parents map their own ARN and each tag to the same blueprint", () => {
  const distribution = withTags(link("ARN"), "distribution");
  for (const parent of [distribution, withTags(link("Arn"))]) {
    expect(schemaErrors(parent)).toEqual([]);
    expect(check(parent, tag)).toEqual([]);
  }
});

test("a map entry supplies both the key and the value of a tag", () => {
  const bucket: Blueprint = readJson(
    "blueprints/aws/s3vectors/vector-bucket.json",
  );
  const tags = bucket.fields.find((f) => f.name === "tags")!;
  const bucketTag = { ...tag, id: "aws/s3vectors/tag" };
  tags.subResource = {
    blueprintId: bucketTag.id,
    mappings: [
      { parent: "vectorBucketArn", child: "Resource" },
      { parent: "tags", mapKey: true, child: "Key" },
      { parent: "tags", child: "Value" },
    ],
  };
  expect(schemaErrors(bucket)).toEqual([]);
  expect(check(bucket, bucketTag)).toEqual([]);
});

test("a policy can share the bucket's identity and map the document from a single field", () => {
  const policy: Blueprint = readJson(
    "blueprints/aws/s3vectors/vector-bucket-policy.json",
  );
  const bucket = blueprint("aws/s3vectors/vector-bucket", {
    identity: { fields: ["arn"], notes: [] },
    fields: [
      field("arn"),
      field("document", {
        subResource: {
          blueprintId: policy.id,
          mappings: [
            { parent: "arn", child: "vectorBucketArn" },
            { parent: "document", child: "policy" },
          ],
        },
      }),
    ],
  });
  expect(schemaErrors(bucket)).toEqual([]);
  expect(check(bucket, policy)).toEqual([]);
});

test("a link needs a blueprint ID and at least one pair of field paths", () => {
  for (const invalid of [
    { ...link("Arn"), blueprintId: "tag" },
    { blueprintId: tag.id, mappings: [] },
    { blueprintId: tag.id, mappings: [{ parent: "Arn" }] },
  ]) {
    expect(schemaErrors(withTags(invalid)).join()).toContain("subResource");
  }
});

test("the link must resolve to a different blueprint", () => {
  const parent = withTags(link("Arn"));
  expect(check(parent).join()).toContain(
    "unknown blueprint: aws/cloudfront/tag",
  );
  expect(
    check(withTags({ ...link("Arn"), blueprintId: parent.id })).join(),
  ).toContain("itself");
});

test("the mapping must use the linked field and identify the child unambiguously", () => {
  const invalid = link("ARN");
  invalid.mappings = [
    invalid.mappings[0],
    { parent: "Name", child: "Resource" },
    { parent: "Id", child: "Unknown", mapKey: true },
  ];
  const errors = check(withTags(invalid), tag).join("\n");
  expect(errors).toContain("unknown parent field: ARN");
  expect(errors).toContain("maps Resource more than once");
  expect(errors).toContain("mapKey requires");
  expect(errors).toContain("no field of aws/cloudfront/tag: Unknown");
  expect(errors).toContain("omits identity field Key");
  expect(errors).toContain("needs a mapping from Tags.Items");
});
