import { createHash } from "node:crypto";
import { S3Client } from "@aws-sdk/client-s3";
import {
  call,
  type Envelope,
} from "../../../../blueprints/cloudflare/transport.ts";
import { accountId, type Jurisdiction } from "../helpers.ts";

/** An S3 client with the access key that R2 derives from the API token. */
export async function s3(jurisdiction?: Jurisdiction) {
  const { result } = await call<Envelope & { result: { id: string } }>(
    "GET /accounts/{account_id}/tokens/verify",
    { path: { account_id: accountId } },
  );
  const host = [accountId, jurisdiction, "r2.cloudflarestorage.com"]
    .filter(Boolean)
    .join(".");
  return new S3Client({
    region: "auto",
    endpoint: `https://${host}`,
    credentials: {
      accessKeyId: result.id,
      secretAccessKey: createHash("sha256")
        .update(process.env.CLOUDFLARE_API_TOKEN!)
        .digest("hex"),
    },
  });
}
