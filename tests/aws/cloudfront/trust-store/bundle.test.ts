import { expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsNotFoundError,
  AwsQuotaExceededError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError, expectLeftOut } from "../../../helpers.ts";
import {
  bucketRegion,
  bundleNotFound,
  bundles,
  certificate,
  cloudfront,
  failure,
  invalidBundle,
  type Location,
  s3,
  source,
  trustStores,
  unthrottled,
  withoutMetadata,
} from "./helpers.ts";

const trustStore = trustStores();
const bucket = bundles();

// Checks that CreateTrustStore of a new trust store from `bad` is refused
// with `entry`.
async function refusedByCreate(
  bad: Location,
  Class: typeof AwsInvalidInputError,
  entry: Parameters<typeof expectError>[2],
) {
  expectError(
    await failure(
      unthrottled(() =>
        cloudfront.createTrustStore({
          Name: `bp-ts-refused-${Math.random().toString(36).slice(2, 10)}`,
          CaCertificatesBundleSource: source(bad),
        }),
      ),
    ),
    Class,
    entry,
  );
}

test("CreateTrustStore and UpdateTrustStore with a bundle that isn't PEM, is empty, or holds a certificate that isn't a CA's are refused with InvalidArgument 'The request contains an invalid CA Certificates Bundle.', and the trust store is unchanged", async () => {
  const created = await trustStore({
    CaCertificatesBundleSource: source(await bucket.put(certificate())),
  });
  const Id = created.TrustStore!.Id!;
  for (const body of ["not a certificate", "", certificate({ ca: false })]) {
    const bad = source(await bucket.put(body));
    await refusedByCreate(
      bad.CaCertificatesBundleS3Location,
      AwsInvalidInputError,
      invalidBundle,
    );
    expectError(
      await failure(
        cloudfront.updateTrustStore({
          Id,
          IfMatch: created.ETag!,
          CaCertificatesBundleSource: bad,
        }),
      ),
      AwsInvalidInputError,
      invalidBundle,
    );
  }
  expect(
    withoutMetadata(await cloudfront.getTrustStore({ Identifier: Id })),
  ).toEqual(withoutMetadata(created));
});

test("CreateTrustStore and UpdateTrustStore with a Bucket, Key or Version that doesn't exist, or a Region other than the bucket's, are refused with EntityNotFound 'The specified CA Certificates Bundle does not exist.'", async () => {
  const good = await bucket.put(certificate());
  const created = await trustStore({
    CaCertificatesBundleSource: source(good),
  });
  const Id = created.TrustStore!.Id!;
  for (const bad of [
    { ...good, Bucket: `${bucket.Bucket}-missing`, Version: undefined },
    { ...good, Key: "missing.pem", Version: undefined },
    { ...good, Version: "missing" },
    { ...good, Region: "us-east-1" },
    { ...good, Region: "eu-west-1" },
  ]) {
    await refusedByCreate(bad, AwsNotFoundError, bundleNotFound);
    expectError(
      await failure(
        cloudfront.updateTrustStore({
          Id,
          IfMatch: created.ETag!,
          CaCertificatesBundleSource: source(bad),
        }),
      ),
      AwsNotFoundError,
      bundleNotFound,
    );
  }
  expect(
    withoutMetadata(await cloudfront.getTrustStore({ Identifier: Id })),
  ).toEqual(withoutMetadata(created));
});

test("CreateTrustStore and UpdateTrustStore with a Region that isn't in the form of a region's are refused with MalformedXML", async () => {
  const good = await bucket.put(certificate());
  const created = await trustStore({
    CaCertificatesBundleSource: source(good),
  });
  const bad = { ...good, Region: "nowhere-1" };
  const entry = {
    kind: "invalid input",
    code: "MalformedXML",
    status: 400,
    message:
      "1 validation error detected: Value 'nowhere-1' at 'caCertificatesBundleSource.caCertificatesBundleS3Location.region' failed to satisfy constraint: Member must satisfy regular expression pattern: ([a-z]+-){2,3}\\d+",
  };
  await refusedByCreate(bad, AwsInvalidInputError, entry);
  expectError(
    await failure(
      cloudfront.updateTrustStore({
        Id: created.TrustStore!.Id!,
        IfMatch: created.ETag!,
        CaCertificatesBundleSource: source(bad),
      }),
    ),
    AwsInvalidInputError,
    entry,
  );
});

test("CreateTrustStore without CaCertificatesBundleSource is refused with MalformedXML that the member must not be null", async () => {
  expectError(
    await failure(
      cloudfront.createTrustStore({ Name: "bp-ts-no-source" } as never),
    ),
    AwsInvalidInputError,
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'caCertificatesBundleSource' failed to satisfy constraint: Member must not be null",
    },
  );
});

test("a bundle of 25 CA certificates is accepted, and CreateTrustStore and UpdateTrustStore with 26 are refused with EntityLimitExceeded", async () => {
  const certificates = Array.from({ length: 26 }, () => certificate());
  const created = await trustStore({
    CaCertificatesBundleSource: source(
      await bucket.put(certificates.slice(1).join("")),
    ),
  });
  expect(created.TrustStore!.NumberOfCaCertificates).toBe(25);
  const tooMany = await bucket.put(certificates.join(""));
  const entry = {
    kind: "quota",
    code: "EntityLimitExceeded",
    status: 400,
    message:
      "The number of certificates in the CA certificate bundle exceeds the maximum allowed. Request a quota increase or reduce the number of certificates in the bundle.",
  };
  await refusedByCreate(tooMany, AwsQuotaExceededError, entry);
  expectError(
    await failure(
      cloudfront.updateTrustStore({
        Id: created.TrustStore!.Id!,
        IfMatch: created.ETag!,
        CaCertificatesBundleSource: source(tooMany),
      }),
    ),
    AwsQuotaExceededError,
    entry,
  );
});

test("CreateTrustStore reads the version of the object that Version names, or the latest without it, and the trust store keeps the certificates it read after the object changes or is deleted", async () => {
  const older = await bucket.put(certificate());
  const newer = await bucket.put(certificate() + certificate(), older.Key);
  const pinned = await trustStore({
    CaCertificatesBundleSource: source(older),
  });
  expect(pinned.TrustStore!.NumberOfCaCertificates).toBe(1);
  const { Version, ...latest } = newer;
  const unpinned = await trustStore({
    CaCertificatesBundleSource: source(latest),
  });
  expect(unpinned.TrustStore!.NumberOfCaCertificates).toBe(2);

  await bucket.put(certificate() + certificate() + certificate(), older.Key);
  await s3.deleteObject({ Bucket: older.Bucket, Key: older.Key });
  for (const [created, count] of [
    [pinned, 1],
    [unpinned, 2],
  ] as const) {
    const read = await cloudfront.getTrustStore({
      Identifier: created.TrustStore!.Id!,
    });
    expect(read.TrustStore!.NumberOfCaCertificates).toBe(count);
    expect(read.TrustStore!.Status).toBe("active");
  }
});

test("NumberOfCaCertificates counts a certificate that the bundle repeats twice, and a blank line between certificates is accepted", async () => {
  const repeated = certificate();
  for (const body of [
    repeated + repeated,
    `${certificate()}\n${certificate()}`,
  ]) {
    const created = await trustStore({
      CaCertificatesBundleSource: source(await bucket.put(body)),
    });
    expect(created.TrustStore!.NumberOfCaCertificates).toBe(2);
    await trustStore.destroy(created.TrustStore!.Id!);
  }
});

test("no answer of CreateTrustStore, GetTrustStore, UpdateTrustStore or ListTrustStores has CaCertificatesBundleSource or its members", async () => {
  const first = await bucket.put(certificate());
  const second = await bucket.put(certificate());
  const created = await trustStore({
    CaCertificatesBundleSource: source(first),
  });
  const Id = created.TrustStore!.Id!;
  const updated = await cloudfront.updateTrustStore({
    Id,
    IfMatch: created.ETag!,
    CaCertificatesBundleSource: source(second),
  });
  const read = await cloudfront.getTrustStore({ Identifier: Id });
  const listed = await cloudfront.listTrustStores({ MaxItems: 100 });
  const sent = (location: Location) => ({
    // Only the names of these are checked.
    CaCertificatesBundleSource: null,
    CaCertificatesBundleS3Location: null,
    Bucket: location.Bucket,
    Key: location.Key,
    Region: bucketRegion,
    Version: location.Version,
  });
  expectLeftOut(
    {
      CreateTrustStore: withoutMetadata(created),
      ListTrustStores: withoutMetadata(listed),
    },
    sent(first),
  );
  expectLeftOut(
    {
      UpdateTrustStore: withoutMetadata(updated),
      GetTrustStore: withoutMetadata(read),
      ListTrustStores: withoutMetadata(listed),
    },
    sent(second),
  );
});
