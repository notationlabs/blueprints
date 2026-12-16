import { expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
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

test("UpdateTrustStore with only UseClientCertificateOCSPEndpoint changes it and keeps the certificates, and with only CaCertificatesBundleSource replaces the certificates and keeps UseClientCertificateOCSPEndpoint; each answer and GetTrustStore show the change at once, active, with the same Id, Arn and Name, a later LastModifiedTime and a new ETag", async () => {
  const created = await trustStore({
    CaCertificatesBundleSource: source(await bucket.put(certificate())),
  });
  const { Id, Arn, Name } = created.TrustStore!;
  let previous = created;
  const steps = [
    [{ UseClientCertificateOCSPEndpoint: true }, 1, true],
    [
      {
        CaCertificatesBundleSource: source(
          await bucket.put(certificate() + certificate() + certificate()),
        ),
      },
      3,
      true,
    ],
    [
      {
        UseClientCertificateOCSPEndpoint: false,
        CaCertificatesBundleSource: source(
          await bucket.put(certificate() + certificate()),
        ),
      },
      2,
      false,
    ],
  ] as const;
  for (const [change, count, ocsp] of steps) {
    const updated = await cloudfront.updateTrustStore({
      Id: Id!,
      IfMatch: previous.ETag!,
      ...change,
    });
    expect(updated.TrustStore).toEqual({
      Id,
      Arn,
      Name,
      Status: "active",
      NumberOfCaCertificates: count,
      LastModifiedTime: expect.any(Date),
      UseClientCertificateOCSPEndpoint: ocsp,
    });
    expect(updated.TrustStore!.LastModifiedTime!.getTime()).toBeGreaterThan(
      previous.TrustStore!.LastModifiedTime!.getTime(),
    );
    expect(updated.ETag).not.toBe(previous.ETag);
    expect(
      withoutMetadata(await cloudfront.getTrustStore({ Identifier: Id! })),
    ).toEqual(withoutMetadata(updated));
    previous = updated;
  }
});

test("UpdateTrustStore with neither CaCertificatesBundleSource nor UseClientCertificateOCSPEndpoint is refused with InvalidArgument, and the trust store is unchanged", async () => {
  const created = await trustStore({
    CaCertificatesBundleSource: source(await bucket.put(certificate())),
  });
  const Id = created.TrustStore!.Id!;
  expectError(
    await failure(cloudfront.updateTrustStore({ Id, IfMatch: created.ETag! })),
    AwsInvalidInputError,
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "Invalid parameter received. UpdateTrustStoreRequest",
    },
  );
  expect(
    withoutMetadata(await cloudfront.getTrustStore({ Identifier: Id })),
  ).toEqual(withoutMetadata(created));
});

test("CreateTrustStore with UseClientCertificateOCSPEndpoint true answers it, and GetTrustStore reads it", async () => {
  const created = await trustStore({
    CaCertificatesBundleSource: source(await bucket.put(certificate())),
    UseClientCertificateOCSPEndpoint: true,
  });
  expect(created.TrustStore!.UseClientCertificateOCSPEndpoint).toBe(true);
  const read = await cloudfront.getTrustStore({
    Identifier: created.TrustStore!.Id!,
  });
  expect(read.TrustStore!.UseClientCertificateOCSPEndpoint).toBe(true);
});
