import { test } from "vitest";
import {
  AwsPermissionError,
  CloudFront,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { name, region } from "../helpers.ts";
import { failure, missingId } from "./helpers.ts";

// The default user in .env has no CloudFront permissions.
const denied = new CloudFront({ region });

test("a caller whose policies don't allow the call is AccessDenied 403 from CreateTrustStore, GetTrustStore, UpdateTrustStore, DeleteTrustStore and ListTrustStores", async () => {
  const CaCertificatesBundleSource = {
    CaCertificatesBundleS3Location: {
      Bucket: "bp-ts-denied",
      Key: "bundle.pem",
      Region: "eu-north-1",
    },
  };
  const calls = [
    () =>
      denied.createTrustStore({
        Name: name("ts-denied"),
        CaCertificatesBundleSource,
      }),
    () => denied.getTrustStore({ Identifier: missingId }),
    () =>
      denied.updateTrustStore({
        Id: missingId,
        IfMatch: "E23ZP02F085DFQ",
        UseClientCertificateOCSPEndpoint: true,
      }),
    () => denied.deleteTrustStore({ Id: missingId, IfMatch: "E23ZP02F085DFQ" }),
    () => denied.listTrustStores({}),
  ];
  for (const call of calls) {
    expectError(await failure(call()), AwsPermissionError, {
      kind: "permission",
      code: "AccessDenied",
      status: 403,
      message:
        "User: {principal} is not authorized to perform: cloudfront:{action} on resource: {resource} because no identity-based policy allows the cloudfront:{action} action",
    });
  }
});
