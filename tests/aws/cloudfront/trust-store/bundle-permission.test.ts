import { expect, test } from "vitest";
import { AwsNotFoundError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { name } from "../helpers.ts";
import { clientAllowing } from "../permissions.ts";
import {
  bundleNotFound,
  bundles,
  certificate,
  failure,
  source,
  trustStores,
} from "./helpers.ts";

const trustStore = trustStores();
const bucket = bundles();
const actions = ["cloudfront:CreateTrustStore", "cloudfront:UpdateTrustStore"];
const cloudFrontOnly = clientAllowing(actions);
const withS3Read = clientAllowing([...actions, "s3:GetObject"]);
const withS3VersionRead = clientAllowing([...actions, "s3:GetObjectVersion"]);

const current = {
  bundle: "a private S3 bundle",
  action: "s3:GetObject",
  versioned: false,
  withoutRead: cloudFrontOnly,
  withRead: withS3Read,
};
const explicitVersion = {
  bundle: "a private S3 bundle with Version",
  action: "s3:GetObjectVersion",
  versioned: true,
  withoutRead: withS3Read,
  withRead: withS3VersionRead,
};

async function bundleSource(body: string, versioned: boolean) {
  const { Bucket, Key, Region, Version } = await bucket.put(body);
  if (versioned) {
    expect(Version).toBeTruthy();
    return source({ Bucket, Key, Region, Version });
  }
  return source({ Bucket, Key, Region });
}

test.each([current, explicitVersion])(
  "CreateTrustStore returns EntityNotFound for $bundle without $action and succeeds with it",
  async ({ versioned, withoutRead, withRead }) => {
    const input = {
      Name: name("ts-bundle-perm"),
      CaCertificatesBundleSource: await bundleSource(certificate(), versioned),
    };
    const create = async (caller: typeof cloudFrontOnly) => {
      const created = await caller.createTrustStore(input);
      trustStore.track(created.TrustStore!.Id!);
      return created;
    };

    expectError(
      await failure(create(withoutRead)),
      AwsNotFoundError,
      bundleNotFound,
    );
    const created = await create(withRead);
    expect(created.TrustStore!.NumberOfCaCertificates).toBe(1);
  },
);

test.each([current, explicitVersion])(
  "UpdateTrustStore returns EntityNotFound for $bundle without $action and succeeds with it",
  async ({ versioned, withoutRead, withRead }) => {
    const created = await trustStore({
      Name: name("ts-bundle-perm"),
      CaCertificatesBundleSource: source(await bucket.put(certificate())),
    });
    const input = {
      Id: created.TrustStore!.Id!,
      IfMatch: created.ETag!,
      CaCertificatesBundleSource: await bundleSource(
        certificate() + certificate(),
        versioned,
      ),
    };

    expectError(
      await failure(withoutRead.updateTrustStore(input)),
      AwsNotFoundError,
      bundleNotFound,
    );
    const updated = await withRead.updateTrustStore(input);
    expect(updated.TrustStore!.NumberOfCaCertificates).toBe(2);
  },
);

test("UpdateTrustStore changes only UseClientCertificateOCSPEndpoint without S3 permissions", async () => {
  const created = await trustStore({
    CaCertificatesBundleSource: source(await bucket.put(certificate())),
  });
  expect(created.TrustStore!.UseClientCertificateOCSPEndpoint).toBe(false);
  const updated = await cloudFrontOnly.updateTrustStore({
    Id: created.TrustStore!.Id!,
    IfMatch: created.ETag!,
    UseClientCertificateOCSPEndpoint: true,
  });
  expect(updated.TrustStore!.UseClientCertificateOCSPEndpoint).toBe(true);
  expect(updated.TrustStore!.NumberOfCaCertificates).toBe(1);
});
