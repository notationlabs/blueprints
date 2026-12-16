import { setTimeout as sleep } from "node:timers/promises";
import { IAM } from "@aws-sdk/client-iam";
import { STS } from "@aws-sdk/client-sts";
import { afterAll } from "vitest";
import {
  AwsError,
  CloudFront,
  type Credentials,
} from "../../../blueprints/aws/cloudfront/index.ts";
import { credentials, name, region, retryThrottled } from "./helpers.ts";

const iam = new IAM({ region, credentials });
const sts = new STS({ region, credentials });
const roles = new Map<string, boolean>();

afterAll(async () => {
  await Promise.all(
    [...roles].map(async ([RoleName, hasPolicy]) => {
      if (hasPolicy)
        await iam.deleteRolePolicy({ RoleName, PolicyName: "bp-allowed" });
      await iam.deleteRole({ RoleName });
    }),
  );
});

/** Creates a client that assumes a temporary test role with only the listed permissions. */
export function clientAllowing(actions: string[] = []) {
  let session: Promise<Credentials> | undefined;
  return new CloudFront({
    region,
    credentials: () => (session ??= assume(actions).then(waitForCloudFront)),
  });
}

// CloudFront can reject a fresh STS token before it checks permissions.
// AccessDenied on a read confirms that CloudFront recognises the role.
async function waitForCloudFront(credentials: Credentials) {
  const client = new CloudFront({ region, credentials });
  for (let attempt = 0; ; attempt++) {
    try {
      await retryThrottled(() => client.listDistributions({ MaxItems: 1 }));
      return credentials;
    } catch (error) {
      if (!(error instanceof AwsError) || error.status !== 403) throw error;
      if (error.code === "AccessDenied") return credentials;
      if (error.code !== "InvalidClientTokenId" || attempt >= 10) throw error;
      await sleep(1000);
    }
  }
}

async function assume(actions: string[]) {
  const caller = await sts.getCallerIdentity({});
  const RoleName = name("cf-perm");
  const { Role } = await iam.createRole({
    RoleName,
    AssumeRolePolicyDocument: JSON.stringify({
      Version: "2012-10-17",
      Statement: [
        {
          Effect: "Allow",
          Principal: { AWS: caller.Arn },
          Action: "sts:AssumeRole",
        },
      ],
    }),
  });
  roles.set(RoleName, false);
  if (actions.length) {
    await iam.putRolePolicy({
      RoleName,
      PolicyName: "bp-allowed",
      PolicyDocument: JSON.stringify({
        Version: "2012-10-17",
        Statement: [{ Effect: "Allow", Action: actions, Resource: "*" }],
      }),
    });
    roles.set(RoleName, true);
  }
  // IAM can take several seconds to propagate the new role to STS.
  for (let attempt = 0; ; attempt++) {
    try {
      const { Credentials } = await sts.assumeRole({
        RoleArn: Role!.Arn,
        RoleSessionName: "bp-cloudfront",
      });
      if (actions.length) await sleep(10_000);
      return {
        accessKeyId: Credentials!.AccessKeyId!,
        secretAccessKey: Credentials!.SecretAccessKey!,
        sessionToken: Credentials!.SessionToken!,
        expiration: Credentials!.Expiration,
      };
    } catch (error) {
      if (
        attempt >= 20 ||
        !(error instanceof Error && error.name === "AccessDenied")
      )
        throw error;
      await sleep(3000);
    }
  }
}
