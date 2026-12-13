import { setTimeout as sleep } from "node:timers/promises";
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
  unthrottled,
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

const missingIfMatch = {
  kind: "invalid input",
  code: "MalformedXML",
  status: 400,
  message:
    "1 validation error detected: Value null at 'ifMatch' failed to satisfy constraint: Member must not be null",
};

test("UpdateTrustStore and DeleteTrustStore without IfMatch are refused with MalformedXML, with a value that isn't an ETag with InvalidIfMatchVersion, and with an earlier ETag with PreconditionFailed, and the trust store is unchanged", async () => {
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
  expectError(
    await failure(cloudfront.updateTrustStore({ Id, ...change } as never)),
    AwsInvalidInputError,
    missingIfMatch,
  );
  expectError(
    await failure(cloudfront.deleteTrustStore({ Id } as never)),
    AwsInvalidInputError,
    missingIfMatch,
  );
  const IfMatch = "not-an-etag";
  expectError(
    await failure(cloudfront.updateTrustStore({ Id, IfMatch, ...change })),
    AwsInvalidInputError,
    invalidIfMatch,
  );
  expectError(
    await failure(cloudfront.deleteTrustStore({ Id, IfMatch })),
    AwsInvalidInputError,
    invalidIfMatch,
  );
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

test("every new trust store has the same first ETag; an UpdateTrustStore that changes a value answers a new ETag and LastModifiedTime, which GetTrustStore and ListTrustStores return, even when it changes the value back; and one that sends the current values, even from another object with the same certificates, keeps both", async () => {
  const pem = certificate();
  const location = await bucket.put(pem);
  const copy = await bucket.put(pem);
  const other = await bucket.put(certificate());
  const a = await trustStore({ CaCertificatesBundleSource: source(location) });
  const b = await trustStore({ CaCertificatesBundleSource: source(location) });
  expect(a.ETag).toBe(b.ETag);
  const Id = a.TrustStore!.Id!;
  const seen = new Set([a.ETag]);
  let current = a;
  const steps = [
    [{ UseClientCertificateOCSPEndpoint: false }, false],
    [{ CaCertificatesBundleSource: source(location) }, false],
    [{ CaCertificatesBundleSource: source(copy) }, false],
    [{ UseClientCertificateOCSPEndpoint: true }, true],
    [{ UseClientCertificateOCSPEndpoint: true }, false],
    [{ UseClientCertificateOCSPEndpoint: false }, true],
    [{ CaCertificatesBundleSource: source(other) }, true],
    [{ CaCertificatesBundleSource: source(location) }, true],
  ] as const;
  for (const [change, changes] of steps) {
    // LastModifiedTime has millisecond precision.
    await sleep(10);
    const answer = await unthrottled(() =>
      cloudfront.updateTrustStore({ Id, IfMatch: current.ETag!, ...change }),
    );
    const modified = answer.TrustStore!.LastModifiedTime!.getTime();
    const previous = current.TrustStore!.LastModifiedTime!.getTime();
    if (changes) {
      expect(seen.has(answer.ETag)).toBe(false);
      expect(modified).toBeGreaterThan(previous);
    } else {
      expect(answer.ETag).toBe(current.ETag);
      expect(modified).toBe(previous);
    }
    seen.add(answer.ETag);
    current = answer;
    const read = await unthrottled(() =>
      cloudfront.getTrustStore({ Identifier: Id }),
    );
    expect(read.ETag).toBe(answer.ETag);
    expect(read.TrustStore!.LastModifiedTime).toEqual(
      answer.TrustStore!.LastModifiedTime,
    );
    const listed = await unthrottled(() =>
      cloudfront.listTrustStores({ MaxItems: 100 }),
    );
    expect(listed.TrustStoreList?.find((store) => store.Id === Id)?.ETag).toBe(
      answer.ETag,
    );
  }
});
