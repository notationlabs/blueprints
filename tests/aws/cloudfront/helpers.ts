import { randomBytes } from "node:crypto";
import { CloudFront as AwsCloudFront } from "@aws-sdk/client-cloudfront";

// CloudFront's API is global and served from us-east-1.
export const region = "us-east-1";

// Share the SDK's refreshable credential provider with the generated clients.
export const sdk = new AwsCloudFront({ region });
export const credentials = sdk.config.credentials;

// A name that no other run uses.
export function name(label: string): string {
  return `bp-${label}-${randomBytes(4).toString("hex")}`;
}
