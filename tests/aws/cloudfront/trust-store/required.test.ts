import { test } from "vitest";
import {
  AwsInvalidInputError,
  AwsNotFoundError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { name } from "../helpers.ts";
import {
  bundles,
  certificate,
  cloudfront,
  failure,
  source,
  trustStores,
} from "./helpers.ts";

const create = trustStores();
const bucket = bundles();

test("CreateTrustStore and UpdateTrustStore require Bucket, Key and Region in the S3 location", async () => {
  const location = await bucket.put(certificate());
  const created = await create({
    CaCertificatesBundleSource: source(location),
  });
  for (const field of ["Bucket", "Key", "Region"] as const) {
    const CaCertificatesBundleSource = source({
      ...location,
      [field]: undefined,
    });
    for (const call of [
      () => create({ CaCertificatesBundleSource }),
      () =>
        cloudfront.updateTrustStore({
          Id: created.TrustStore!.Id!,
          IfMatch: created.ETag!,
          CaCertificatesBundleSource,
        }),
    ]) {
      expectError(await failure(call()), AwsInvalidInputError, {
        kind: "invalid input",
        code: "MalformedXML",
        status: 400,
      });
    }
  }
});

test("CreateTrustStore without a tag Key returns InternalFailure 500 and creates no resource", async () => {
  const Name = name("tag-key");
  const Tags = { Items: [{ Value: "without-key" }] } as never;
  expectError(
    await failure(
      create({
        Name,
        Tags,
        CaCertificatesBundleSource: source(await bucket.put(certificate())),
      }),
    ),
    AwsInvalidInputError,
    {
      kind: "invalid input",
      code: "InternalFailure",
      status: 500,
      message: "UnknownError",
    },
  );
  expectError(
    await failure(cloudfront.getTrustStore({ Identifier: Name })),
    AwsNotFoundError,
    {
      kind: "not found",
      code: "EntityNotFound",
      status: 404,
    },
  );
});
