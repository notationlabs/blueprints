import { randomBytes } from "node:crypto";
import { CloudFront as AwsCloudFront } from "@aws-sdk/client-cloudfront";

// CloudFront's API is global and served from us-east-1.
export const region = "us-east-1";

// The default AWS user in .env has no CloudFront permissions, so the tests use
// the admin user.
export const credentials = {
  accessKeyId: process.env.AWS_ADMIN_ACCESS_KEY_ID!,
  secretAccessKey: process.env.AWS_ADMIN_SECRET_ACCESS_KEY!,
};

// The AWS SDK client, for the calls that no blueprint describes.
export const sdk = new AwsCloudFront({ region, credentials });

// A name that no other run uses.
export function name(label: string): string {
  return `bp-${label}-${randomBytes(4).toString("hex")}`;
}
