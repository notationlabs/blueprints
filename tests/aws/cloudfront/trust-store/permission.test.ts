import { test } from "vitest";
import {
  AwsNotFoundError,
  AwsPermissionError,
  CloudFront,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { name, region } from "../helpers.ts";
import {
  bundles,
  certificate,
  failure,
  missingId,
  notFound,
  source,
  trustStores,
} from "./helpers.ts";

const trustStore = trustStores();
const bucket = bundles();

// The default user in .env has no CloudFront permissions.
const denied = new CloudFront({ region });

const accessDenied = {
  kind: "permission",
  code: "AccessDenied",
  status: 403,
  message:
    "User: {principal} is not authorized to perform: cloudfront:{action} on resource: {resource} because no identity-based policy allows the cloudfront:{action} action",
} as const;

test("a caller whose policies don't allow the call is AccessDenied 403 from CreateTrustStore, GetTrustStore, UpdateTrustStore, DeleteTrustStore and ListTrustStores", async () => {
  const CaCertificatesBundleSource = source(await bucket.put(certificate()));
  const created = await trustStore({ CaCertificatesBundleSource });
  const { Id, Name } = created.TrustStore!;
  const IfMatch = created.ETag!;
  const calls = [
    () =>
      denied.createTrustStore({
        Name: name("ts-denied"),
        CaCertificatesBundleSource,
      }),
    () => denied.getTrustStore({ Identifier: Id! }),
    () => denied.getTrustStore({ Identifier: Name! }),
    () =>
      denied.updateTrustStore({
        Id: Id!,
        IfMatch,
        UseClientCertificateOCSPEndpoint: true,
      }),
    () => denied.deleteTrustStore({ Id: Id!, IfMatch }),
    () => denied.listTrustStores({}),
  ];
  for (const call of calls) {
    expectError(await failure(call()), AwsPermissionError, accessDenied);
  }
});

test("GetTrustStore by a caller whose policies don't allow it, of an ID that no trust store has, is refused with EntityNotFound, while UpdateTrustStore and DeleteTrustStore of it are AccessDenied", async () => {
  expectError(
    await failure(denied.getTrustStore({ Identifier: missingId })),
    AwsNotFoundError,
    notFound,
  );
  expectError(
    await failure(
      denied.updateTrustStore({
        Id: missingId,
        IfMatch: "E23ZP02F085DFQ",
        UseClientCertificateOCSPEndpoint: true,
      }),
    ),
    AwsPermissionError,
    accessDenied,
  );
  expectError(
    await failure(
      denied.deleteTrustStore({ Id: missingId, IfMatch: "E23ZP02F085DFQ" }),
    ),
    AwsPermissionError,
    accessDenied,
  );
});
