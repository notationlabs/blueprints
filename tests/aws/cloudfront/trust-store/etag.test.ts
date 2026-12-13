import { expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsPreconditionError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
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

const invalidIfMatch = {
  kind: "invalid input",
  code: "InvalidIfMatchVersion",
  status: 400,
  message: "The If-Match version is missing or not valid for the resource.",
};
const preconditionFailed = {
  kind: "refused",
  code: "PreconditionFailed",
  status: 412,
  message:
    "Your request is missing requirements for this operation. Update your request and try again.",
};

test("UpdateTrustStore and DeleteTrustStore without IfMatch, or with a value that isn't an ETag, are refused with InvalidIfMatchVersion, and with an earlier ETag with PreconditionFailed, and the trust store is unchanged", async () => {
  const CaCertificatesBundleSource = source(await bucket.put(certificate()));
  const created = await trustStore({ CaCertificatesBundleSource });
  const Id = created.TrustStore!.Id!;
  const updated = await cloudfront.updateTrustStore({
    Id,
    IfMatch: created.ETag!,
    UseClientCertificateOCSPEndpoint: true,
  });
  const before = withoutMetadata(
    await cloudfront.getTrustStore({ Identifier: Id }),
  );
  const change = { UseClientCertificateOCSPEndpoint: false };
  for (const IfMatch of [undefined, "not-an-etag"]) {
    expectError(
      await failure(
        cloudfront.updateTrustStore({ Id, IfMatch, ...change } as never),
      ),
      AwsInvalidInputError,
      invalidIfMatch,
    );
    expectError(
      await failure(cloudfront.deleteTrustStore({ Id, IfMatch } as never)),
      AwsInvalidInputError,
      invalidIfMatch,
    );
  }
  expectError(
    await failure(
      cloudfront.updateTrustStore({ Id, IfMatch: created.ETag!, ...change }),
    ),
    AwsPreconditionError,
    preconditionFailed,
  );
  expectError(
    await failure(cloudfront.deleteTrustStore({ Id, IfMatch: created.ETag! })),
    AwsPreconditionError,
    preconditionFailed,
  );
  expect(
    withoutMetadata(await cloudfront.getTrustStore({ Identifier: Id })),
  ).toEqual(before);
  await cloudfront.deleteTrustStore({ Id, IfMatch: updated.ETag! });
});

test("every new trust store has the same first ETag, and each UpdateTrustStore, even one that sends the current values, answers a new ETag that GetTrustStore and ListTrustStores return", async () => {
  const location = await bucket.put(certificate());
  const a = await trustStore({ CaCertificatesBundleSource: source(location) });
  const b = await trustStore({ CaCertificatesBundleSource: source(location) });
  expect(a.ETag).toBe(b.ETag);
  const Id = a.TrustStore!.Id!;
  const seen = new Set([a.ETag]);
  let ETag = a.ETag!;
  for (const change of [
    { UseClientCertificateOCSPEndpoint: false },
    { CaCertificatesBundleSource: source(location) },
  ]) {
    const answer = await cloudfront.updateTrustStore({
      Id,
      IfMatch: ETag,
      ...change,
    });
    expect(seen.has(answer.ETag)).toBe(false);
    seen.add(answer.ETag);
    ETag = answer.ETag!;
    expect((await cloudfront.getTrustStore({ Identifier: Id })).ETag).toBe(
      ETag,
    );
    const listed = await cloudfront.listTrustStores({ MaxItems: 100 });
    expect(listed.TrustStoreList?.find((store) => store.Id === Id)?.ETag).toBe(
      ETag,
    );
  }
});
