import { expect, test, vi } from "vitest";
import { returningCallsMap } from "../../cli/lib/checks/fields.ts";
import { templatesFit } from "../../cli/lib/checks/functions.ts";
import { checkBlueprints } from "../../cli/lib/checks/index.ts";
import { crossCallsResolve } from "../../cli/lib/checks/references.ts";
import { schemaErrors } from "../../cli/lib/checks/schema.ts";
import { subResourcesResolve } from "../../cli/lib/checks/sub-resources.ts";
import { toSubject } from "../../cli/lib/checks/subject.ts";
import * as files from "../../cli/lib/files/blueprints.ts";
import { clients } from "../../cli/lib/writers/clients.ts";
import { readJson } from "../../cli/utils/json.ts";
import type { Blueprint, SubResource } from "../../schema/index.d.ts";
import { blueprint, call, field, file } from "./fixtures.ts";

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
  for (const parent of [distribution, withTags(link("ARN"))]) {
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
  tags.subResource.mappings[1] = { parent: "tags", child: "Key" };
  expect(check(bucket, bucketTag).join()).toContain("Use mapKey");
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
    { ...link("ARN"), blueprintId: "tag" },
    { blueprintId: tag.id, mappings: [] },
    { blueprintId: tag.id, mappings: [{ parent: "ARN" }] },
  ]) {
    expect(schemaErrors(withTags(invalid)).join()).toContain("subResource");
  }
});

test("the link must resolve to a different blueprint", () => {
  const parent = withTags(link("ARN"));
  expect(check(parent).join()).toContain(
    "unknown blueprint: aws/cloudfront/tag",
  );
  expect(
    check(withTags({ ...link("ARN"), blueprintId: parent.id })).join(),
  ).toContain("itself");
});

test("the mapping must use the linked field and identify the child unambiguously", () => {
  const invalid = link("Arn");
  invalid.mappings = [
    invalid.mappings[0],
    { parent: "Name", child: "Resource" },
    { parent: "Id", child: "Value", mapKey: true },
    { parent: "Name", child: "Unknown" },
  ];
  const errors = check(withTags(invalid), tag).join("\n");
  expect(errors).toContain("unknown parent field: Arn");
  expect(errors).toContain("maps Resource more than once");
  expect(errors).toContain("mapKey requires");
  expect(errors).toContain("no field of aws/cloudfront/tag: Unknown");
  expect(errors).toContain("omits identity field Key");
  expect(errors).toContain("needs a mapping from Tags.Items");
});

test("a tag link belongs on Items, not the wrapper or a parallel collection", () => {
  const mapping = link("ARN");
  const parent = withTags(mapping, "distribution");
  const tags = parent.fields.find((f) => f.name === "Tags")!;
  delete tags.fields![0]!.subResource;
  tags.subResource = mapping;
  expect(check(parent, tag).join()).toContain(
    "cannot select an entry from Tags.Items[].Key",
  );

  mapping.mappings[1] = { parent: "Origins.Items[].Id", child: "Key" };
  expect(check(withTags(mapping, "distribution"), tag).join()).toContain(
    "cannot select an entry from Origins.Items[].Id",
  );
});

test("the tag key must identify an entry, even if the value comes from the entry", () => {
  const mapping = link("ARN");
  mapping.mappings[1] = { parent: "Name", child: "Key" };
  expect(check(withTags(mapping), tag).join()).toContain(
    "must identify each entry",
  );
  mapping.mappings[1] = { parent: "Tags.Items", child: "Key" };
  expect(check(withTags(mapping), tag).join()).toContain(
    "(object) to Key (string)",
  );
});

test("an enclosing map key identifies the stage of its policy", () => {
  const parent = blueprint("example/api/service", {
    fields: [
      field("id"),
      field("stages", {
        type: "map<string, object>",
        fields: [
          field("policy", {
            subResource: {
              blueprintId: "example/api/policy",
              mappings: [
                { parent: "stages", mapKey: true, child: "stage" },
                { parent: "stages[].policy", child: "document" },
              ],
            },
          }),
        ],
      }),
    ],
  });
  const policy = blueprint("example/api/policy", {
    identity: { fields: ["stage"], notes: [] },
    fields: [field("stage"), field("document")],
  });
  expect(check(parent, policy)).toEqual([]);
});

test("Cloudflare Access can mix inline application policies and reusable policy references", () => {
  const app: Blueprint = readJson(
    "blueprints/cloudflare/access/application.json",
  );
  const policy: Blueprint = readJson(
    "blueprints/cloudflare/access/application-policy.json",
  );
  const policies = app.fields.find((f) => f.name === "policies")!;
  const id = policies.fields!.find((f) => f.name === "id")!;
  id.references!.when = { field: "policies[].reusable", is: ["true"] };
  policies.subResource = {
    blueprintId: policy.id,
    when: { field: "policies[].reusable", is: ["false"] },
    mappings: [
      { parent: "account_id", child: "account_id" },
      { parent: "id", child: "app_id" },
      ...policies.fields!.map((f) => ({
        parent: "policies[]." + f.name,
        child: f.name,
      })),
    ],
  };
  expect(schemaErrors(app)).toEqual([]);
  expect(check(app, policy)).toEqual([]);
  policies.subResource.when = { field: "policies[].reusable", is: ["typo"] };
  id.references!.when = { field: "missing", set: true };
  expect(check(app, policy).join()).toContain(
    "invalid value for policies[].reusable",
  );
  expect(check(app, policy).join()).toContain(
    "references.when names an unknown field",
  );
});

test("a parent can cite the tag calls that read its entries and change its ETag", () => {
  const send = { path: "Resource", field: "Resource" };
  const child = {
    ...tag,
    calls: [
      call("TagResource", {
        sends: [send, { path: "Tags.Items[].Key", field: "Key" }],
      }),
      call("ListTagsForResource", {
        sends: [send],
        returns: [{ path: "Tags.Items[].Key", field: "Key" }],
      }),
    ],
  };
  const value = field("Value", {
    returnedBy: [{ blueprintId: child.id, call: "ListTagsForResource" }],
  });
  const parent = blueprint("aws/cloudfront/store", {
    identity: { fields: ["Arn"], notes: [] },
    fields: [
      field("Arn"),
      field("ETag", {
        role: "output",
        changedBy: [{ blueprintId: child.id, call: "TagResource" }],
      }),
      field("Tags", {
        type: "object",
        fields: [
          field("Items", {
            type: "list<object>",
            subResource: link("Arn"),
            fields: [field("Key"), value],
          }),
        ],
      }),
    ],
  });
  const subjects = [parent, child].map((b) => toSubject(file(b)));
  const store = subjects[0]!;
  expect(crossCallsResolve(store, subjects)).toEqual([]);
  expect(returningCallsMap(store, subjects).join()).toContain(
    "don't map the field",
  );
  child.calls[1]!.returns.push({ path: "Tags.Items[].Value", field: "Value" });
  expect(returningCallsMap(store, subjects)).toEqual([]);
});

test("API Gateway APIs and stages build different ARNs for the same tag call", async () => {
  const source: Blueprint = readJson("blueprints/aws/apigatewayv2/api.json");
  const tagging = source.calls.find((c) => c.name === "TagResource")!;
  const forms = tagging.sends.find((s) => s.path === "ResourceArn")!.template!;
  for (const form of forms) form.blueprintId ??= source.id;
  const arn = { path: "ResourceArn", field: "ResourceArn", template: forms };
  const service = { provider: source.provider, service: source.service };
  const child = blueprint("aws/apigatewayv2/tag", {
    ...service,
    name: "Tag",
    identity: { fields: ["ResourceArn", "Key"], notes: [] },
    fields: [field("ResourceArn"), field("Key"), field("Value")],
    calls: [{ ...tagging, sends: [arn] }],
    sources: source.sources,
    tests: source.tests,
  });
  function parent(name: "Api" | "Stage", builderFunction: string) {
    const ids: Blueprint["identity"]["fields"] =
      name === "Api" ? ["ApiId"] : ["ApiId", "StageName"];
    return blueprint("aws/apigatewayv2/" + name.toLowerCase(), {
      ...service,
      name,
      identity: { fields: ids, notes: [] },
      fields: [
        ...ids.map((id) => field(id)),
        field("Tags", {
          type: "map<string, string>",
          updatedBy: [{ blueprintId: child.id, call: "TagResource" }],
          subResource: {
            blueprintId: child.id,
            mappings: [
              { builderFunction, child: "ResourceArn" },
              { parent: "Tags", mapKey: true, child: "Key" },
              { parent: "Tags", child: "Value" },
            ],
          },
        }),
      ],
    });
  }
  const blueprints = [
    parent("Api", "apiArn"),
    parent("Stage", "stageArn"),
    child,
  ];
  const subjects = blueprints.map((b) => toSubject(file(b)));
  for (const subject of subjects) {
    expect(schemaErrors(subject.blueprint)).toEqual([]);
    expect(templatesFit(subject, subjects)).toEqual([]);
    expect(subResourcesResolve(subject, subjects)).toEqual([]);
    expect(crossCallsResolve(subject, subjects)).toEqual([]);
  }
  const { generated, failed } = await clients(blueprints.map(file));
  expect(failed).toEqual(new Map());
  const client = generated.get("blueprints/aws/apigatewayv2/index.ts")!;
  expect(client.match(/export function (apiArn|stageArn)\(/g)?.sort()).toEqual([
    "export function apiArn(",
    "export function stageArn(",
  ]);
  expect(check(parent("Stage", "apiArn"), child).join()).toContain(
    "needs a template named apiArn for aws/apigatewayv2/stage",
  );
});

test("pok check reports a missing sub-resource blueprint", ({
  onTestFinished,
}) => {
  onTestFinished(() => {
    vi.restoreAllMocks();
  });
  const parent = file(withTags(link("ARN")));
  vi.spyOn(files, "readBlueprints").mockReturnValue([parent]);
  vi.spyOn(files, "scopedFiles").mockReturnValue([parent.filePath]);
  expect(checkBlueprints(parent.blueprint.id)[0]!.errors.join()).toContain(
    "unknown blueprint: aws/cloudfront/tag",
  );
});
