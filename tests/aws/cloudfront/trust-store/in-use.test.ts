import { expect, test } from "vitest";
import { AwsPreconditionError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { distributions } from "../distribution/helpers.ts";
import {
  bundles,
  certificate,
  cloudfront,
  failure,
  source,
  trustStores,
} from "./helpers.ts";

// The trust stores are deleted after the distributions, since Vitest runs the
// afterAll hooks in reverse order.
const trustStore = trustStores();
const distribution = distributions();
const bucket = bundles();

test(
  "DeleteTrustStore of a trust store that a distribution's ViewerMtlsConfig names is refused with CannotDeleteEntityWhileInUse 409, and UpdateTrustStore of it succeeds",
  { tags: ["cost"] },
  async () => {
    const created = await trustStore({
      CaCertificatesBundleSource: source(await bucket.put(certificate())),
    });
    const Id = created.TrustStore!.Id!;
    const { DefaultCacheBehavior } = (
      await import("../distribution/helpers.ts")
    ).minimalConfig();
    await distribution({
      HttpVersion: "http2",
      DefaultCacheBehavior: {
        ...DefaultCacheBehavior,
        ViewerProtocolPolicy: "https-only",
      },
      ViewerMtlsConfig: {
        Mode: "required",
        TrustStoreConfig: { TrustStoreId: Id },
      },
    });
    expectError(
      await failure(
        cloudfront.deleteTrustStore({ Id, IfMatch: created.ETag! }),
      ),
      AwsPreconditionError,
      {
        kind: "refused",
        code: "CannotDeleteEntityWhileInUse",
        status: 409,
        message:
          "The specified trust store is currently associated with a distribution. You must disassociate the trust store before you can delete it.",
      },
    );
    const updated = await cloudfront.updateTrustStore({
      Id,
      IfMatch: created.ETag!,
      CaCertificatesBundleSource: source(
        await bucket.put(certificate() + certificate()),
      ),
    });
    expect(updated.TrustStore!.NumberOfCaCertificates).toBe(2);
  },
);
