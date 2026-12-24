import { createHash } from "node:crypto";
import { S3Client } from "@aws-sdk/client-s3";
import {
  call,
  type Envelope,
} from "../../../blueprints/cloudflare/transport.ts";
import { expect } from "vitest";
import { accountId, failure, settle } from "./helpers.ts";

// An S3 client for the account, with the access key that R2 derives from the
// API token: the token's ID, and the SHA-256 of its value.
export async function s3Client(): Promise<S3Client> {
  return new S3Client({
    region: "auto",
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: await tokenId(),
      secretAccessKey: createHash("sha256")
        .update(process.env.CLOUDFLARE_API_TOKEN!)
        .digest("hex"),
    },
  });
}

// An account token and a user token are verified by different calls.
async function tokenId() {
  const verify = (name: string) =>
    settle(
      call<Envelope & { result: { id: string } }>(name, {
        path: { account_id: accountId },
      }),
    );
  const account = await verify("GET /accounts/{account_id}/tokens/verify");
  if (account.ok) return account.body.result.id;
  const user = await verify("GET /user/tokens/verify");
  if (user.ok) return user.body.result.id;
  throw user.error;
}

// Awaits a call that Cloudflare must refuse with this status, code and, when
// given, message.
export async function refused(
  promise: Promise<unknown>,
  status: number,
  code: number,
  message?: string,
) {
  const error = await failure(promise);
  expect({ status: error.status, code: error.code }).toEqual({
    status,
    code: String(code),
  });
  if (message !== undefined) expect(error.message).toBe(message);
}

export const pause = (ms: number) =>
  new Promise((resolve) => setTimeout(resolve, ms));
