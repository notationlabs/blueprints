import { STS } from "@aws-sdk/client-sts";
import { expect, test } from "vitest";
import {
  AwsNotFoundError,
  trustStoreArn,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { credentials, name, region } from "../helpers.ts";
import {
  bundles,
  certificate,
  cloudfront,
  failure,
  notFound,
  source,
  trustStores,
  withoutMetadata,
} from "./helpers.ts";

const trustStore = trustStores();
const bucket = bundles();

test("CreateTrustStore answers the trust store active at once, with an Id, the ARN arn:aws:cloudfront::{account}:trust-store/{Id}, its Name, the number of CA certificates, UseClientCertificateOCSPEndpoint false and an ETag, and GetTrustStore by its Id, ARN or Name and ListTrustStores read the same at once", async () => {
  const account = (await new STS({ region, credentials }).getCallerIdentity({}))
    .Account!;
  const location = await bucket.put(certificate() + certificate());
  const Name = name("ts");
  const created = await trustStore({
    Name,
    CaCertificatesBundleSource: source(location),
  });
  const store = created.TrustStore!;
  expect(store.Id).toMatch(/^ts_[A-Za-z0-9]+$/);
  expect(store).toEqual({
    Id: store.Id,
    Arn: trustStoreArn({ account, Id: store.Id! }),
    Name,
    Status: "active",
    NumberOfCaCertificates: 2,
    LastModifiedTime: expect.any(Date),
    UseClientCertificateOCSPEndpoint: false,
  });
  expect(created.ETag).toEqual(expect.any(String));

  for (const Identifier of [store.Id!, store.Arn!, Name]) {
    expect(
      withoutMetadata(await cloudfront.getTrustStore({ Identifier })),
    ).toEqual({ TrustStore: store, ETag: created.ETag });
  }
  const listed = await cloudfront.listTrustStores({ MaxItems: 100 });
  const { UseClientCertificateOCSPEndpoint, ...summary } = store;
  expect(listed.TrustStoreList).toContainEqual({
    ...summary,
    ETag: created.ETag,
  });
});

test("after DeleteTrustStore, GetTrustStore is refused with EntityNotFound and ListTrustStores leaves the trust store out at once", async () => {
  const created = await trustStore({
    CaCertificatesBundleSource: source(await bucket.put(certificate())),
  });
  const Id = created.TrustStore!.Id!;
  await cloudfront.deleteTrustStore({ Id, IfMatch: created.ETag! });
  expectError(
    await failure(cloudfront.getTrustStore({ Identifier: Id })),
    AwsNotFoundError,
    notFound,
  );
  const listed = await cloudfront.listTrustStores({ MaxItems: 100 });
  expect(listed.TrustStoreList?.map((store) => store.Id)).not.toContain(Id);
});
