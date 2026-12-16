import { expect, test } from "vitest";
import { CloudFront } from "../../../../blueprints/aws/cloudfront/index.ts";
import { retryThrottled } from "../function/helpers.ts";
import { credentials } from "../helpers.ts";
import {
  bundles,
  certificate,
  cloudfront,
  source,
  trustStores,
} from "./helpers.ts";

const create = trustStores();
const bucket = bundles();

test("GetTrustStore from eu-west-2 reads the trust store created from us-east-1", async () => {
  const { TrustStore, ETag } = await create({
    CaCertificatesBundleSource: source(await bucket.put(certificate())),
  });
  const client = new CloudFront({ region: "eu-west-2", credentials });
  const got = await retryThrottled(() =>
    client.getTrustStore({ Identifier: TrustStore!.Id! }),
  );

  expect(got.TrustStore).toEqual(TrustStore);
  expect(got.ETag).toBe(ETag);
});

const virginia = bundles("us-east-1");

test("CreateTrustStore and UpdateTrustStore import bundles from both eu-west-2 and us-east-1", async () => {
  for (const [first, second] of [
    [bucket, virginia],
    [virginia, bucket],
  ] as const) {
    const created = await create({
      CaCertificatesBundleSource: source(await first.put(certificate())),
    });
    expect(created.TrustStore!.NumberOfCaCertificates).toBe(1);
    const Id = created.TrustStore!.Id!;
    const updated = await cloudfront.updateTrustStore({
      Id,
      IfMatch: created.ETag!,
      CaCertificatesBundleSource: source(
        await second.put(certificate() + certificate()),
      ),
    });
    expect(updated.TrustStore!.NumberOfCaCertificates).toBe(2);
    const read = await cloudfront.getTrustStore({ Identifier: Id });
    expect(read.TrustStore!.NumberOfCaCertificates).toBe(2);
  }
});
