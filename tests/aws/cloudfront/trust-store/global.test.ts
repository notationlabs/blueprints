import { expect, test } from "vitest";
import { CloudFront } from "../../../../blueprints/aws/cloudfront/index.ts";
import { retryThrottled } from "../function/helpers.ts";
import { credentials } from "../helpers.ts";
import { bundles, certificate, source, trustStores } from "./helpers.ts";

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
