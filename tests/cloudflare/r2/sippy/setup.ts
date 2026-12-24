import { createHash } from "node:crypto";
import {
  CreateAccessKeyCommand,
  CreateUserCommand,
  DeleteAccessKeyCommand,
  DeleteUserCommand,
  DeleteUserPolicyCommand,
  IAMClient,
  PutUserPolicyCommand,
  UpdateAccessKeyCommand,
} from "@aws-sdk/client-iam";
import {
  CreateBucketCommand,
  DeleteBucketCommand,
  DeleteObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { call } from "../../../../blueprints/cloudflare/transport.ts";
import {
  accountId,
  bucketCall,
  bucketName,
  inJurisdiction,
  makeBucket,
  settle,
  type Jurisdiction,
} from "../helpers.ts";

export const region = process.env.AWS_REGION!;

export const sippy = <Result = Sippy>(
  method: string,
  bucket: string,
  body?: unknown,
  jurisdiction?: Jurisdiction,
) =>
  bucketCall<Result>(method, bucket, "/sippy", {
    body,
    header: inJurisdiction(jurisdiction),
  });

export interface Sippy {
  enabled: boolean;
  source?: Record<string, string>;
  destination?: Record<string, string>;
}

export const readSippy = async (bucket: string) =>
  (await sippy("GET", bucket)).result;

/**
 * The S3 credentials of the API token: its ID, and the SHA-256 of its value.
 */
export async function r2Credentials() {
  const { result } = await call<{ result: { id: string } }>(
    "GET /accounts/{account_id}/tokens/verify",
    { path: { account_id: accountId } },
  );
  const secretAccessKey = createHash("sha256")
    .update(process.env.CLOUDFLARE_API_TOKEN!)
    .digest("hex");
  return { accessKeyId: result.id, secretAccessKey };
}

export async function r2Client() {
  return new S3Client({
    region: "auto",
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: await r2Credentials(),
  });
}

/**
 * An S3 bucket with the given objects, and an IAM user that can only read it.
 * `remove` deletes all of them.
 */
export async function makeSource(objects: Record<string, string>) {
  const s3 = new S3Client({ region });
  const iam = new IAMClient({ region });
  const name = bucketName("sippy-source");
  const UserName = name;
  const PolicyName = "read";
  let accessKeyId = "";
  const remove = async () => {
    const steps = [
      ...(accessKeyId
        ? [
            () =>
              iam.send(
                new DeleteAccessKeyCommand({
                  UserName,
                  AccessKeyId: accessKeyId,
                }),
              ),
          ]
        : []),
      () => iam.send(new DeleteUserPolicyCommand({ UserName, PolicyName })),
      () => iam.send(new DeleteUserCommand({ UserName })),
      ...Object.keys(objects).map(
        (Key) => () => s3.send(new DeleteObjectCommand({ Bucket: name, Key })),
      ),
      () => s3.send(new DeleteBucketCommand({ Bucket: name })),
    ];
    const failed: unknown[] = [];
    for (const step of steps) {
      await step().catch((error) => {
        // A setup that stopped early didn't make all of them.
        if (!/^NoSuch/.test(error.name)) failed.push(error);
      });
    }
    if (failed.length > 0) {
      throw new AggregateError(failed, `AWS resources left: ${name}`);
    }
  };
  try {
    await s3.send(
      new CreateBucketCommand({
        Bucket: name,
        CreateBucketConfiguration: {
          LocationConstraint: region as never,
        },
      }),
    );
    for (const [Key, Body] of Object.entries(objects)) {
      await s3.send(new PutObjectCommand({ Bucket: name, Key, Body }));
    }
    await iam.send(new CreateUserCommand({ UserName }));
    await iam.send(
      new PutUserPolicyCommand({
        UserName,
        PolicyName,
        PolicyDocument: JSON.stringify({
          Version: "2012-10-17",
          Statement: [
            {
              Effect: "Allow",
              Action: ["s3:ListBucket*", "s3:GetObject*"],
              Resource: [`arn:aws:s3:::${name}`, `arn:aws:s3:::${name}/*`],
            },
          ],
        }),
      }),
    );
    const { AccessKey } = await iam.send(
      new CreateAccessKeyCommand({ UserName }),
    );
    accessKeyId = AccessKey!.AccessKeyId!;
    const source = {
      provider: "aws",
      bucket: name,
      region,
      accessKeyId,
      secretAccessKey: AccessKey!.SecretAccessKey!,
    };
    const destination = { provider: "r2", ...(await r2Credentials()) };
    const config = { source, destination };
    // A new access key takes some seconds to work everywhere in AWS.
    const bucket = await makeBucket("sippy-probe");
    const until = Date.now() + 90_000;
    while (!(await settle(sippy("PUT", bucket, config))).ok) {
      if (Date.now() > until) throw new Error("the access key never worked");
      await new Promise((done) => setTimeout(done, 3_000));
    }
    await sippy("DELETE", bucket);
    const setKeyStatus = (Status: "Active" | "Inactive") =>
      iam.send(
        new UpdateAccessKeyCommand({
          UserName,
          AccessKeyId: accessKeyId,
          Status,
        }),
      );
    return { name, config, setKeyStatus, remove };
  } catch (error) {
    await remove().catch((left) => {
      throw new AggregateError([error, left], left.message);
    });
    throw error;
  }
}
