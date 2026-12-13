import { expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError, expectLeftOut } from "../../../helpers.ts";
import {
  bundles,
  certificate,
  cloudfront,
  failure,
  source,
  trustStores,
  withoutMetadata,
} from "./helpers.ts";

const trustStore = trustStores();
const bucket = bundles();

const sorted = (items: Array<{ Key?: string; Value?: string }> = []) =>
  [...items].sort((a, b) => a.Key!.localeCompare(b.Key!));

test("CreateTrustStore sets Tags, which ListTagsForResource reads by the trust store's ARN, TagResource adds or changes and UntagResource removes, and no answer of the trust store's own calls has them", async () => {
  const created = await trustStore({
    CaCertificatesBundleSource: source(await bucket.put(certificate())),
    Tags: {
      Items: [
        { Key: "bp-first", Value: "one-value" },
        { Key: "bp-second", Value: "two-value" },
      ],
    },
  });
  const Resource = created.TrustStore!.Arn!;
  const tags = async () =>
    sorted((await cloudfront.listTagsForResource({ Resource })).Tags?.Items);
  expect(await tags()).toEqual([
    { Key: "bp-first", Value: "one-value" },
    { Key: "bp-second", Value: "two-value" },
  ]);
  await cloudfront.tagResource({
    Resource,
    Tags: {
      Items: [
        { Key: "bp-second", Value: "changed-value" },
        { Key: "bp-third", Value: "three-value" },
      ],
    },
  });
  expect(await tags()).toEqual([
    { Key: "bp-first", Value: "one-value" },
    { Key: "bp-second", Value: "changed-value" },
    { Key: "bp-third", Value: "three-value" },
  ]);
  await cloudfront.untagResource({
    Resource,
    TagKeys: { Items: ["bp-first", "bp-third"] },
  });
  expect(await tags()).toEqual([{ Key: "bp-second", Value: "changed-value" }]);

  const Id = created.TrustStore!.Id!;
  const updated = await cloudfront.updateTrustStore({
    Id,
    IfMatch: created.ETag!,
    UseClientCertificateOCSPEndpoint: true,
  });
  const read = await cloudfront.getTrustStore({ Identifier: Id });
  const listed = await cloudfront.listTrustStores({ MaxItems: 100 });
  expectLeftOut(
    {
      CreateTrustStore: withoutMetadata(created),
      GetTrustStore: withoutMetadata(read),
      UpdateTrustStore: withoutMetadata(updated),
      ListTrustStores: withoutMetadata(listed),
    },
    {
      Tags: null,
      "one-value": "one-value",
      "changed-value": "changed-value",
    },
  );
});

test("CreateTrustStore with a tag key that has a character other than letters, numbers, spaces and _ . : / = + - @ is refused with MalformedXML", async () => {
  expectError(
    await failure(
      cloudfront.createTrustStore({
        Name: "bp-ts-bad-tag",
        CaCertificatesBundleSource: source(await bucket.put(certificate())),
        Tags: { Items: [{ Key: "bad!key#", Value: "value" }] },
      }),
    ),
    AwsInvalidInputError,
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value 'bad!key#' at 'tags.items.1.member.key' failed to satisfy constraint: Member must satisfy regular expression pattern: ([\\p{L}\\p{Z}\\p{N}_.:/=+\\-@]*)",
    },
  );
});
