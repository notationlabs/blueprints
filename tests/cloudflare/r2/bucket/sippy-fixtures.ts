import { createHash, randomBytes } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import {
  CreateAccessKeyCommand,
  CreateUserCommand,
  DeleteAccessKeyCommand,
  DeleteUserCommand,
  DeleteUserPolicyCommand,
  IAMClient,
  PutUserPolicyCommand,
} from "@aws-sdk/client-iam";
import {
  CreateBucketCommand,
  DeleteBucketCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
  type BucketLocationConstraint,
} from "@aws-sdk/client-s3";
import type { BucketJurisdiction } from "../../../../blueprints/cloudflare/r2/bucket.ts";
import { accountId } from "./helpers";

const region = process.env.AWS_REGION!;
const adminCredentials = {
  accessKeyId: process.env.AWS_ADMIN_ACCESS_KEY_ID!,
  secretAccessKey: process.env.AWS_ADMIN_SECRET_ACCESS_KEY!,
};
const s3 = new S3Client({ region, credentials: adminCredentials });
const iam = new IAMClient({ region, credentials: adminCredentials });

// Each fixture adds a function that removes what it made. `cleanUp` runs them
// in reverse order and keeps going when one fails, so that one failure doesn't
// leave the other resources behind.
const cleanups: (() => Promise<unknown>)[] = [];

export async function cleanUp(): Promise<void> {
  const failures: unknown[] = [];
  while (cleanups.length > 0) {
    const fn = cleanups.pop()!;
    try {
      await fn();
    } catch (error) {
      failures.push(error);
    }
  }
  if (failures.length > 0) {
    throw new AggregateError(failures, "cleanup failed");
  }
}

export interface S3Source {
  bucket: string;
  region: string;
  accessKeyId: string;
  secretAccessKey: string;
}

// Creates an S3 bucket and an IAM user with the read and list permissions that
// the Sippy docs ask for, and returns the user's access key.
export async function createS3Source(): Promise<S3Source> {
  const suffix = randomBytes(4).toString("hex");
  const bucket = `bp-sippy-src-${suffix}`;
  const userName = `bp-sippy-${suffix}`;

  await s3.send(
    new CreateBucketCommand({
      Bucket: bucket,
      CreateBucketConfiguration: {
        LocationConstraint: region as BucketLocationConstraint,
      },
    }),
  );
  cleanups.push(async () => {
    const list = await s3.send(new ListObjectsV2Command({ Bucket: bucket }));
    for (const { Key } of list.Contents ?? []) {
      await s3.send(new DeleteObjectCommand({ Bucket: bucket, Key }));
    }
    await s3.send(new DeleteBucketCommand({ Bucket: bucket }));
  });

  await iam.send(new CreateUserCommand({ UserName: userName }));
  cleanups.push(() => iam.send(new DeleteUserCommand({ UserName: userName })));

  await iam.send(
    new PutUserPolicyCommand({
      UserName: userName,
      PolicyName: "sippy-read",
      PolicyDocument: JSON.stringify({
        Version: "2012-10-17",
        Statement: [
          {
            Effect: "Allow",
            Action: ["s3:ListBucket*", "s3:GetObject*"],
            Resource: [`arn:aws:s3:::${bucket}`, `arn:aws:s3:::${bucket}/*`],
          },
        ],
      }),
    }),
  );
  cleanups.push(() =>
    iam.send(
      new DeleteUserPolicyCommand({
        UserName: userName,
        PolicyName: "sippy-read",
      }),
    ),
  );

  const key = await iam.send(
    new CreateAccessKeyCommand({ UserName: userName }),
  );
  const accessKeyId = key.AccessKey!.AccessKeyId!;
  cleanups.push(() =>
    iam.send(
      new DeleteAccessKeyCommand({
        UserName: userName,
        AccessKeyId: accessKeyId,
      }),
    ),
  );

  const source = {
    bucket,
    region,
    accessKeyId,
    secretAccessKey: key.AccessKey!.SecretAccessKey!,
  };
  await waitForS3Access(source);
  return source;
}

// A new IAM access key takes several seconds before S3 accepts it.
async function waitForS3Access(source: S3Source): Promise<void> {
  const client = new S3Client({
    region: source.region,
    credentials: {
      accessKeyId: source.accessKeyId,
      secretAccessKey: source.secretAccessKey,
    },
  });
  for (let attempt = 0; ; attempt++) {
    try {
      await client.send(new ListObjectsV2Command({ Bucket: source.bucket }));
      return;
    } catch (error) {
      if (attempt >= 30) throw error;
      await sleep(2000);
    }
  }
}

export async function putSourceObject(
  bucket: string,
  key: string,
  body: string,
): Promise<void> {
  await s3.send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: body }));
}

export interface R2Credentials {
  tokenId: string;
  accessKeyId: string;
  secretAccessKey: string;
}

const tokensBase = `https://api.cloudflare.com/client/v4/accounts/${accountId}/tokens`;

async function tokenApi(method: string, path: string, body?: unknown) {
  const response = await fetch(`${tokensBase}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}`,
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: response.status, body: (await response.json()) as any };
}

// The ID of the "Workers R2 Storage Bucket Item Write" permission group.
const bucketItemWrite = "2efd5506f9c8494dacb1fa10a3e7d5b6";

// Creates an account API token that can read and write the objects of one
// bucket, and returns it as R2 S3 credentials. The access key ID is the
// token's ID and the secret access key is the SHA-256 hash of its value.
export async function createR2Credentials(
  bucket: string,
  jurisdiction: BucketJurisdiction = "default",
): Promise<R2Credentials> {
  const res = await tokenApi("POST", "", {
    name: `bp-sippy-${bucket}`,
    policies: [
      {
        effect: "allow",
        permission_groups: [{ id: bucketItemWrite }],
        resources: {
          [`com.cloudflare.edge.r2.bucket.${accountId}_${jurisdiction}_${bucket}`]:
            "*",
        },
      },
    ],
  });
  if (!res.body.success) {
    throw new Error(
      `token creation failed: ${res.status} ${JSON.stringify(res.body.errors)}`,
    );
  }
  const tokenId: string = res.body.result.id;
  cleanups.push(async () => {
    const del = await tokenApi("DELETE", `/${tokenId}`);
    if (!del.body.success && del.status !== 404) {
      throw new Error(
        `token deletion failed: ${del.status} ${JSON.stringify(del.body.errors)}`,
      );
    }
  });
  const credentials = {
    tokenId,
    accessKeyId: tokenId,
    secretAccessKey: createHash("sha256")
      .update(res.body.result.value)
      .digest("hex"),
  };
  await waitForR2Access(credentials, bucket, jurisdiction);
  return credentials;
}

// A new token takes several seconds before R2 accepts it.
async function waitForR2Access(
  credentials: R2Credentials,
  bucket: string,
  jurisdiction: BucketJurisdiction,
): Promise<void> {
  const client = r2S3Client(credentials, jurisdiction);
  for (let attempt = 0; ; attempt++) {
    try {
      await client.send(new ListObjectsV2Command({ Bucket: bucket }));
      return;
    } catch (error) {
      if (attempt >= 30) throw error;
      await sleep(2000);
    }
  }
}

export function r2S3Client(
  credentials: R2Credentials,
  jurisdiction: BucketJurisdiction = "default",
): S3Client {
  const host =
    jurisdiction === "default"
      ? `${accountId}.r2.cloudflarestorage.com`
      : `${accountId}.${jurisdiction}.r2.cloudflarestorage.com`;
  return new S3Client({
    region: "auto",
    endpoint: `https://${host}`,
    credentials: {
      accessKeyId: credentials.accessKeyId,
      secretAccessKey: credentials.secretAccessKey,
    },
  });
}

export async function getObjectText(
  client: S3Client,
  bucket: string,
  key: string,
): Promise<string> {
  const res = await client.send(
    new GetObjectCommand({ Bucket: bucket, Key: key }),
  );
  return res.Body!.transformToString();
}

export function addCleanup(fn: () => Promise<unknown>): void {
  cleanups.push(fn);
}
