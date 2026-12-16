import { test } from "vitest";
import { AwsNotFoundError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  bundles,
  certificate,
  cloudfront,
  failure,
  missingId,
  notFound,
  source,
  trustStores,
} from "./helpers.ts";

const trustStore = trustStores();
const bucket = bundles();

test("GetTrustStore, UpdateTrustStore and DeleteTrustStore of a deleted trust store, an ID that no trust store has, or a malformed ID are refused with EntityNotFound 'The specified trust store does not exist.'", async () => {
  const created = await trustStore({
    CaCertificatesBundleSource: source(await bucket.put(certificate())),
  });
  const deleted = created.TrustStore!.Id!;
  await cloudfront.deleteTrustStore({ Id: deleted, IfMatch: created.ETag! });
  for (const Id of [deleted, missingId, "bad id!"]) {
    for (const call of [
      () => cloudfront.getTrustStore({ Identifier: Id }),
      () =>
        cloudfront.updateTrustStore({
          Id,
          IfMatch: created.ETag!,
          UseClientCertificateOCSPEndpoint: true,
        }),
      () => cloudfront.deleteTrustStore({ Id, IfMatch: created.ETag! }),
    ]) {
      expectError(await failure(call()), AwsNotFoundError, notFound);
    }
  }
});
